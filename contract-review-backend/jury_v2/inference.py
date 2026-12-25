from functools import lru_cache
from pathlib import Path
import re
import numpy as np
from .features import features, WIDTH
from .interactions import check, finding
from . import VERSION

MODEL = Path(__file__).parent / 'model'
LEVELS = ('low', 'medium', 'high')
MAX_SECTIONS = 1024


def split(text):
    """Keep preambles, numbering and short sections. Preserve original text for citations."""
    markers = list(re.finditer(
        r'(?im)^[ \t]*(?:(section)[ \t]+)?(\d{1,4}(?:\.\d{1,4}){0,4})(?(1)[.):\-]?|(?:[.):\-]|(?<=\d\.\d)))[ \t]+',
        text))
    rows = []
    if markers:
        preamble = text[:markers[0].start()].strip()
        if preamble:
            rows.append(('Preamble', preamble))
        for i, m in enumerate(markers):
            end = markers[i+1].start() if i+1 < len(markers) else len(text)
            rows.append((m[2], text[m.start():end].strip()))
    else:
        rows = [(str(i+1), p.strip()) for i, p in enumerate(text.splitlines()) if p.strip()]
    seen = set()
    for ref, body in rows:
        if ref in seen:
            ref = f'{ref} (part {len(seen)+1})'
        seen.add(ref)
        yield ref, body


@lru_cache(maxsize=1)
def load_models():
    with np.load(MODEL/'unfair.npz', allow_pickle=False) as data:
        risk, offset, threshold = data['weights'], float(data['bias']), float(data['threshold'])
    with np.load(MODEL/'topics.npz', allow_pickle=False) as data:
        classes, weights, bias = data['classes'], data['weights'], data['bias']
    if (risk.shape != (WIDTH,) or weights.shape != (len(classes), WIDTH)
            or bias.shape != (len(classes),) or not 0 < threshold < 1
            or not all(np.isfinite(a).all() for a in (risk, offset, weights, bias))):
        raise ValueError('Invalid bundled model artifacts')
    return risk, offset, threshold, classes, weights, bias


def predict(clauses):
    risk, offset, threshold, classes, weights, bias = load_models()
    rows = []
    for ref, text in clauses:
        vector = features(text)
        topic = 'Unclassified'
        if vector:
            scores = weights[:, list(vector)] @ np.array(list(vector.values()), dtype='f') + bias
            if scores.max() > 0:
                topic = str(classes[scores.argmax()])
        # The annotations are sentence-level. Keep the strongest sentence as evidence.
        best, evidence = 0., ''
        for sentence in re.split(r'(?<=[.?!])\s+|\n+', text):
            if len(sentence.strip()) < 4:
                continue
            vec = features(sentence)
            if not vec:
                continue
            margin = float(risk[list(vec)] @ np.array(list(vec.values()), dtype=float)) + offset
            score = float(1 / (1 + np.exp(-margin)))
            if score > best:
                best, evidence = score, sentence.strip()
        flag = best >= threshold
        rows.append(dict(reference=ref, topic=topic, clause_text=text, ml_source='ml',
                         ml_risk_level='medium' if flag else 'low',
                         ml_confidence=round(best if flag else 1-best, 5),
                         unfair_score=round(best, 5), evidence=evidence if flag else '',
                         indian_risks=[]))
    return rows


def explicit_findings(clauses):
    rules = [
        (r'\b(?:liability (?:is|shall be) (?:unlimited|uncapped)|(?:accepts|assumes|has) (?:unlimited|uncapped) liability|no cap on [^.]{0,50}liability)\b',
         'uncapped', 'The wording suggests open-ended liability.', 'Check exclusions and negotiate a maximum.'),
        (r'\b(?:may|can|is entitled to) (?:increase|change|raise) (?:the )?(?:fees|prices|rates)[^.]{0,80}without (?:prior )?(?:notice|consent)',
         'price_change', 'Pricing can change without advance agreement or notice.', 'Request advance notice and an exit right.'),
        (r'\b(?:may|can) (?:sell|resell|disclose) (?:personal|customer|user) (?:information|data)[^.]{0,70}without (?:obtaining )?(?:consent|permission)',
         'data_use', 'The clause permits sharing or selling data without permission.', 'Restrict processing and onward disclosure.'),
    ]
    for ref, body in clauses:
        for pattern, kind, message, action in rules:
            plain = ' '.join(body.split())
            if any(not re.search(r'\b(?:neither|no|never|not)\b[^.?!]{0,40}$',
                                 plain[max(0, m.start()-50):m.start()], re.I)
                   for m in re.finditer(pattern, plain, re.I)):
                yield finding(kind, 'high', [ref], message, action)


def review(text):
    if not text.strip() or len(text) > 250_000:
        raise ValueError('Please provide 1 to 250,000 characters of contract text.')
    clauses = list(split(text))
    if len(clauses) > MAX_SECTIONS:
        raise ValueError('Too many clauses. Please split the document.')
    rows = predict(clauses)
    findings = list(check(clauses)) + list(explicit_findings(clauses))
    findings.sort(key=lambda f: LEVELS.index(f['level']), reverse=True)
    by_ref = {r['reference']: r for r in rows}
    for row in rows:
        row['final_risk_level'] = row['ml_risk_level']
    for f in findings:
        anchor = by_ref[f['references'][-1]]
        if LEVELS.index(f['level']) > LEVELS.index(anchor['final_risk_level']):
            anchor['final_risk_level'] = f['level']
        refs = ', '.join(f['references'])
        anchor['indian_risks'].append(f"{f['level'].title()} Risk: {f['message']} (Sections {refs}). {f['action']}")
    for row in rows:
        if row['final_risk_level'] == 'medium' and not row['indian_risks']:
            label = row['topic'] if row['topic'] != 'Unclassified' else 'Terms'
            row['indian_risks'].append(f"Medium Risk: {label} in section {row['reference']} may resemble potentially unfair online service terms. Check the evidence and surrounding exceptions.")
    high, medium = [sum(r['final_risk_level'] == level for r in rows) for level in ('high', 'medium')]
    score = min(100, (70 + 10*(high-1) if high else 40 if medium else 0) + min(25, medium*5))
    summary = (f"{findings[0]['message']} " if findings else '') + (
        f'{high} high and {medium} medium review priorities across {len(rows)} sections. '
        'Experimental screening only. A human should verify the full agreement.')
    return dict(engine=VERSION, summary=summary, risk_score=score,
                risk_level='high' if high else 'medium' if medium else 'low',
                findings=findings, clause_results=rows)
