"""Run from the backend root. Only the hand-authored training inputs below are read."""
import json
from pathlib import Path

import numpy as np
from scipy.sparse import csr_matrix
from sklearn.metrics import precision_recall_curve, confusion_matrix
from sklearn.model_selection import GroupKFold, cross_val_predict
from sklearn.svm import LinearSVC

from jury_v2.exposure import MODEL_PATH, WIDTH, vector

ROOT = Path(__file__).parent


def examples():
    for line in (ROOT / 'contrast.txt').read_text(encoding='utf8').splitlines():
        family, positive, negative = line.split('|')
        yield positive, 1, family
        yield negative, 0, family
    for i, line in enumerate((ROOT / 'routine.txt').read_text(encoding='utf8').splitlines()):
        yield line, 0, f'routine-{i%5}'


def main():
    texts, labels, groups = zip(*examples())
    if len(set(t.lower() for t in texts)) != len(texts):
        raise ValueError('Duplicate training clause')
    indices, ptr, values = [], [0], []
    for text in texts:
        features = vector(text)
        indices.extend(features)
        values.extend(features.values())
        ptr.append(len(indices))
    x = csr_matrix((values, indices, ptr), shape=(len(texts), WIDTH))
    y = np.array(labels)
    clf = LinearSVC(C=2, dual=True, random_state=113)
    # Hold out whole clause families, including the protective counterparts.
    oof = cross_val_predict(clf, x, y, groups=groups, cv=GroupKFold(n_splits=5), method='decision_function')
    p, r, t = precision_recall_curve(y, oof)
    # Require high precision on the synthetic development set before adding alerts.
    eligible = np.flatnonzero((p[:-1] >= .88) & (t >= 0))
    if not len(eligible):
        raise ValueError('No usable operating point')
    threshold = float(t[eligible[0]])
    clf.fit(x, y)
    meta = dict(training_rows=len(y), positives=int(y.sum()), method='LinearSVC, grouped five-fold threshold selection',
                labels='synthetic contrasts, not expert reviewed', threshold=threshold,
                development_confusion_tn_fp_fn_tp=confusion_matrix(y, oof >= threshold).ravel().tolist())
    np.savez_compressed(MODEL_PATH, weights=clf.coef_[0].astype('f'), bias=clf.intercept_[0], threshold=threshold)
    MODEL_PATH.with_suffix('.json').write_text(json.dumps(meta, indent=2)+'\n', encoding='utf8')
    print(meta)


if __name__ == '__main__':
    main()
