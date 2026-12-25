"""Train and evaluate the UNFAIR-ToS detector on the pinned LexGLUE splits."""
from pathlib import Path
import hashlib
import json
import re
import numpy as np
import pyarrow.parquet as pq
from scipy.sparse import csr_matrix
from sklearn.svm import LinearSVC
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, average_precision_score, precision_recall_curve
from jury_v2.features import features, WIDTH

REV = 'c23fdff1a6bf74e0e1a71cb86f1e781d37da888c'
CHECKSUMS = {
    'train': '09D6D53AA05A1338D399DA97F36CAE171CA0A85990402318D134A8C668C86182',
    'validation': '6429CCEC1085241B05083880FB73548361BC8FD05A6764152F9B8E43E4C177E6',
    'test': 'CF3A30BE32F5635BC269B12685290A27B144AD837391E776A2070FF0C3A521C4',
}
OUT = Path('jury_v2/model')


def dataset(name, seen):
    path = Path('temp') / (name+'.parquet')
    if hashlib.sha256(path.read_bytes()).hexdigest().upper() != CHECKSUMS[name]:
        raise ValueError(f'Expected official {name} split at revision {REV}')
    values, indices, ptr, targets = [], [], [0], []
    for item in pq.read_table(path).to_pylist():
        text = item['text']
        key = ' '.join(re.findall(r'[a-z]+|\d+', text.lower()))
        if not key or key in seen:
            continue
        seen.add(key)
        labels = item['labels']
        assert all(0 <= label < 8 for label in labels)
        targets.append(int(bool(labels)))
        vec = features(text)
        indices.extend(vec)
        values.extend(vec.values())
        ptr.append(len(values))
    return csr_matrix((values, indices, ptr), shape=(len(targets), WIDTH)), np.array(targets)


def main():
    seen = set()
    train, y = dataset('train', seen)
    valid, v = dataset('validation', seen)
    svm = LinearSVC(C=2, dual=True, class_weight='balanced', random_state=72).fit(train, y)
    # Learn a sigmoid on validation margins. Select the F1 threshold before opening test.
    margins = svm.decision_function(valid).reshape(-1, 1)
    fit = LogisticRegression(C=100, random_state=72).fit(margins, v)
    p, r, t = precision_recall_curve(v, fit.predict_proba(margins)[:, 1])
    threshold = float(t[np.argmax((2*p*r/np.maximum(p+r, 1e-12))[:-1])])
    weights = (fit.coef_[0, 0]*svm.coef_[0]).astype('f')
    bias = float(fit.coef_[0, 0]*svm.intercept_[0] + fit.intercept_[0])
    OUT.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(OUT/'unfair.npz', weights=weights, bias=bias, threshold=threshold)
    test, z = dataset('test', seen)
    scores = 1 / (1+np.exp(-(test @ weights + bias)))
    report = dict(revision=REV, train=len(y), positives=int(y.sum()), validation=len(v),
                  validation_positives=int(v.sum()), test=len(z), threshold=threshold,
                  average_precision=average_precision_score(z, scores),
                  report=classification_report(z, scores >= threshold, target_names=['unmarked', 'flagged'],
                                               output_dict=True, zero_division=0))
    print(report)
    (OUT/'unfair.json').write_text(json.dumps(report, indent=2), encoding='utf8')


if __name__ == '__main__':
    main()
