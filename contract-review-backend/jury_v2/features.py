"""Shared sparse representation. No training text or executable pickles in the runtime."""
import re
import math
from collections import Counter
from zlib import crc32

WIDTH = 65536


def features(text):
    words = re.findall(r"[a-z]+|\d+", text.lower())
    terms = words + [a + ' ' + b for a, b in zip(words, words[1:])]
    counts = Counter(crc32(t.encode()) % WIDTH for t in terms)
    weights = {i: 1 + math.log(n) for i, n in counts.items()}
    norm = math.sqrt(sum(v*v for v in weights.values()))
    return {i: v/norm for i, v in weights.items()}
