"""Train evidence detectors on CUAD v1, with an untouched document split."""
import ast
import csv
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import random
import re

import numpy as np
from scipy.sparse import csr_matrix
from sklearn.metrics import confusion_matrix
from sklearn.svm import LinearSVC
from training.train_topics import SHA, OUT
from jury_v2.features import features, WIDTH


def data():
    path = Path('temp/cuad.csv')
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError('Expected the original CUAD v1 master CSV')
    records = defaultdict(lambda: defaultdict(set))
    csv.field_size_limit(10_000_000)
    with path.open(encoding='utf-8-sig', newline='') as stream:
        reader = csv.reader(stream)
        assert next(reader)[1::2][34:36] == ['Uncapped Liability', 'Cap On Liability']
        for row in reader:
            for k in range(5, 41):
                for text in ast.literal_eval(row[1+2*k] or '[]'):
                    key = ' '.join(re.findall('[a-z]+|[0-9]+', text.lower()))
                    if len(key) >= 35:
                        records[key][row[0]].add(k)
    # Remove normalized boilerplate shared by multiple contracts. When an
    # excerpt has both labels, give the exception precedence.
    for key, docs in sorted(records.items()):
        if len(docs) == 1:
            doc, labels = next(iter(docs.items()))
            yield doc, key, 2 if 34 in labels else 1 if 35 in labels else 0


def main():
    rows = list(data())
    docs = sorted(set(d for d, _, _ in rows))
    random.Random(214).shuffle(docs)
    test = set(docs[:len(docs)//5])
    train = np.array([d not in test for d, _, _ in rows])
    indices, values, ptr = [], [], [0]
    for _, text, _ in rows:
        feat = features(text)
        indices.extend(feat)
        values.extend(feat.values())
        ptr.append(len(values))
    x = csr_matrix((values, indices, ptr), shape=(len(rows), WIDTH))
    y = np.array([label for _, _, label in rows])
    model = LinearSVC(C=2, class_weight='balanced', dual=True, random_state=214)
    model.fit(x[train], y[train])
    scores = model.decision_function(x[~train])
    predicted = np.where(scores.max(axis=1) > 0, scores.argmax(axis=1), 0)
    meta = dict(source='CUAD v1', sha256=SHA, classes=['other', 'limit', 'uncapped'],
                train_contracts=len(docs)-len(test), test_contracts=len(test),
                training_counts=np.bincount(y[train]).tolist(),
                held_out_confusion_actual_by_predicted=confusion_matrix(y[~train], predicted).tolist())
    # Weak pair targets: same-document cap and uncapped evidence, versus
    # cap plus another excerpt. They do not certify a legal dependency.
    groups = defaultdict(lambda: defaultdict(list))
    for i, (doc, _, label) in enumerate(rows):
        groups[doc][label].append(i)
    pairs = []
    rng = random.Random(214)
    for doc, labels in sorted(groups.items()):
        for a in labels[1][:4]:
            for b in labels[2]:
                pairs.append((a, b, 1))
            others = [b for b in labels[1] if b != a] + rng.sample(labels[0], min(2, len(labels[0])))
            for b in others[:4]:
                pairs.append((a, b, 0))
    left, right, target = np.array(pairs).T
    mask = train[left]
    # Both sides, plus their common vocabulary.
    from scipy.sparse import hstack
    joint = hstack([x[left], x[right], x[left].minimum(x[right])], format='csr')
    pair = LinearSVC(C=2, dual=True, class_weight='balanced', random_state=214)
    # Treat linked evidence as review priority, using grouped training folds.
    from sklearn.model_selection import GroupKFold, cross_val_predict
    from sklearn.metrics import precision_recall_curve
    groups = [rows[a][0] for a in left[mask]]
    raw = cross_val_predict(pair, joint[mask], target[mask], groups=groups,
                            cv=GroupKFold(5), method='decision_function')
    precision, recall, thresholds = precision_recall_curve(target[mask], raw)
    f1 = 2 * precision * recall / np.maximum(precision + recall, 1e-12)
    threshold = float(thresholds[np.argmax(f1[:-1])])
    meta['pair_threshold'] = threshold
    pair.fit(joint[mask], target[mask])
    meta['training_pairs'] = np.bincount(target[mask]).tolist()
    meta['derived_pair_confusion'] = confusion_matrix(target[~mask], pair.decision_function(joint[~mask]) >= threshold).tolist()
    role = model.decision_function(x)
    anchor = (role[left].argmax(axis=1) == 1) & (role[left, 1] > 0)
    # Validate the complete two-section decision including both evidence gates.
    linked = anchor & (role[right, 2] > role[right, 1]) & (pair.decision_function(joint) >= threshold)
    meta['linked_confusion'] = confusion_matrix(target[~mask], linked[~mask]).tolist()
    np.savez_compressed(OUT/'context.npz', weights=model.coef_.astype('f'), bias=model.intercept_.astype('f'),
                        pair=pair.coef_.reshape(3, WIDTH).astype('f'), offset=pair.intercept_[0] - threshold)
    print(meta)
    (OUT/'context.json').write_text(json.dumps(meta, indent=2)+'\n')


if __name__ == '__main__':
    main()
