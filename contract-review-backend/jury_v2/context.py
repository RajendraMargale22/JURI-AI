"""Pair related evidence from distinct sections with the CUAD-trained models."""
from functools import lru_cache
from pathlib import Path
import re

import numpy as np
from .features import WIDTH, features


@lru_cache(maxsize=1)
def load_context():
    with np.load(Path(__file__).parent/'model/context.npz', allow_pickle=False) as data:
        values = data['weights'], data['bias'], data['pair'], float(data['offset'])
    if any(np.shape(v) != shape or not np.isfinite(v).all()
           for v, shape in zip(values, [(3, WIDTH), (3,), (3, WIDTH), ()])):
        raise ValueError('Invalid context weights')
    return values


def link_liability(rows):
    weights, bias, pair, offset = load_context()
    anchors = []
    for i, row in enumerate(rows):
        text = re.sub(r'^(?:section\s+)?\d+(?:\.\d+)*[.):-]?\s+', '', row['clause_text'], flags=re.I)
        vec = features(text)
        if not vec:
            continue
        idx, vals = list(vec), np.array(list(vec.values()))
        scores = weights[:, idx] @ vals + bias
        label = int(scores.argmax())
        # Compare up to six prior sections. Don't pair across intervening caps.
        candidates = []
        if anchors and i - anchors[-1][0] <= 6:
            _, left, left_score, ref = anchors[-1]
            overlap = sum(pair[2, j] * min(left[j], vec[j]) for j in left.keys() & vec.keys())
            joint = float(offset + left_score + pair[1, idx] @ vals + overlap)
            if joint >= 0 and scores[2] > scores[1]:
                candidates.append(ref)
        if candidates or (label == 2 and scores[2] > 0):
            row['ml_signals'].append('liability_context')
            row['ml_references'] = candidates + [row['reference']]
            row['ml_risk_level'] = 'medium'
            row['ml_confidence'] = None
            row['evidence'] = row['clause_text']
            row['topic'] = 'Liability'
        elif label == 1 and scores[1] > 0:
            anchors.append((i, vec, float(pair[0, idx] @ vals), row['reference']))
