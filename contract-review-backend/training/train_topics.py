"""python -m training.train_topics from contract-review-backend, with CUAD v1 master CSV."""
import ast
import csv
import hashlib
import json
from collections import defaultdict
from pathlib import Path
import random
import re
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.metrics import classification_report
from sklearn.svm import LinearSVC
from jury_v2.features import features, WIDTH

TOPICS = {
    'Renewal': [5, 6], 'Governing law': [7], 'Restrictions': [8, 9, 10, 11, 12, 13, 14, 16],
    'Termination': [15, 32], 'Assignment': [17, 18], 'Commercial terms': [19, 20, 21, 22],
    'Intellectual property': list(range(23, 32)), 'Audit': [33], 'Liability': [34, 35, 36],
    'Warranty': [37], 'Insurance': [38], 'Claims and beneficiaries': [39, 40],
}
OUT = Path('jury_v2/model')
SHA = '4da237bec677bf5b02212d523857cd57a801adde60e8021de063c8cc06823720'


def main():
    path = Path('temp/cuad.csv')
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError('Expected official CUAD v1 master_clauses.csv')
    csv.field_size_limit(10_000_000)
    records = defaultdict(set)
    with path.open(encoding='utf-8-sig', newline='') as file:
        reader = csv.reader(file)
        columns = next(reader)[1::2]
        assert columns[35] == 'Cap On Liability'
        for row in reader:
            for topic, indices in TOPICS.items():
                for i in indices:
                    for text in ast.literal_eval(row[1+2*i] or '[]'):
                        normalized = ' '.join(re.findall(r'[a-z0-9]+', text.lower()))
                        if len(normalized) >= 35:
                            records[normalized].add((row[0], topic))
    # Drop ambiguous labels and cross-contract duplicates before assigning documents.
    items = [(s, *next(iter(pairs))) for s, pairs in records.items() if len(pairs) == 1]
    docs = sorted({doc for _, doc, _ in items})
    random.Random(72).shuffle(docs)
    holdout = set(docs[:len(docs)//5])
    labels = np.array([label for _, _, label in items])
    test = np.array([doc in holdout for _, doc, _ in items])
    print(len(items), len(docs), 'contracts')
    values, indices, ptr = [], [], [0]
    for s, _, _ in items:
        vec = features(s)
        indices.extend(vec)
        values.extend(vec.values())
        ptr.append(len(values))
    x = csr_matrix((values, indices, ptr), shape=(len(items), WIDTH))
    clf = LinearSVC(C=2, dual=True, class_weight='balanced', random_state=72).fit(x[~test], labels[~test])
    report = classification_report(labels[test], clf.predict(x[test]), output_dict=True, zero_division=0)
    print('Macro', report['macro avg'])
    OUT.mkdir(exist_ok=True, parents=True)
    np.savez_compressed(OUT/'topics.npz', classes=clf.classes_, bias=clf.intercept_.astype('f'),
                        weights=clf.coef_.astype('f'))
    (OUT/'topics.json').write_text(json.dumps(dict(train_documents=len(docs)-len(holdout),
        test_documents=len(holdout), train_clauses=int(sum(~test)), report=report), indent=2))


if __name__ == '__main__':
    main()
