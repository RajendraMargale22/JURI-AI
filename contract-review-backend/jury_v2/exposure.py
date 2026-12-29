"""Independent supervised clause screen. No rule outputs or topic predictions as features."""
from collections import Counter
from functools import lru_cache
import math
from pathlib import Path
import re
from zlib import crc32

import numpy as np

WIDTH = 262144
MODEL_PATH = Path(__file__).parent / 'model' / 'exposure.npz'


def vector(text):
    """Mix words, pairs and within-word fragments, with separate L2 normalization."""
    words = re.findall(r"[a-z]+|\d+", text.lower())
    counts = Counter(words)
    pairs = Counter(a + ' ' + b for a, b in zip(words, words[1:]))
    fragments = Counter()
    for token, freq in counts.items():
        padded = '^' + token + '$'
        for i in range(len(padded) - 3):
            fragments[padded[i:i+4]] += freq
    result = Counter()
    for prefix, group, scale in [('w', counts, 1.), ('p', pairs, .65), ('c', fragments, .85)]:
        if not group:
            continue
        norm = math.sqrt(sum((1 + math.log(n))**2 for n in group.values()))
        for term, n in group.items():
            index = crc32((prefix + term).encode()) % WIDTH
            result[index] += scale * (1 + math.log(n)) / norm
    return result


@lru_cache(maxsize=1)
def load_exposure():
    with np.load(MODEL_PATH, allow_pickle=False) as model:
        weights = model['weights']
        bias, threshold = float(model['bias']), float(model['threshold'])
    if weights.shape != (WIDTH,) or not np.isfinite(weights).all() or not np.isfinite([bias, threshold]).all():
        raise ValueError('Invalid exposure model')
    return weights, bias, threshold


def margin(text):
    weights, bias, _ = load_exposure()
    return bias + math.fsum(float(weights[i]) * value for i, value in vector(text).items())
