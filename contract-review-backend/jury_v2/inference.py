from functools import lru_cache
from pathlib import Path
import re
import numpy as np
from .features import features, WIDTH
from .exposure import load_exposure, margin as exposure_margin
from .interactions import check, finding
from .employment import screen
from .context import link_liability, load_context
from .offer_rules import offer_findings
from .commercial import commercial_findings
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
    load_exposure()
    load_context()
    return risk, offset, threshold, classes, weights, bias


def predict(clauses):
    risk, offset, threshold, classes, weights, bias = load_models()
    cutoff = load_exposure()[2]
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
        strongest, excerpt = None, ''
        for sentence in re.split(r'(?<=[.?!])\s+|\n+', text):
            if len(sentence.strip()) < 4:
                continue
            score_delta = exposure_margin(sentence) - cutoff
            if strongest is None or score_delta > strongest:
                strongest, excerpt = score_delta, sentence.strip()
            vec = features(sentence)
            if not vec:
                continue
            margin = float(risk[list(vec)] @ np.array(list(vec.values()), dtype=float)) + offset
            score = float(1 / (1 + np.exp(-margin)))
            if score > best:
                best, evidence = score, sentence.strip()
        # Keep provenance and signed margin separate. A margin is not a probability.
        signals = []
        if best >= threshold:
            signals.append('online_terms')
        if strongest is not None and strongest >= 0:
            signals.append('contract_exposure')
            evidence = excerpt
        rows.append(dict(reference=ref, topic=topic, clause_text=text, ml_source='ml',
                         ml_risk_level='medium' if signals else 'low',
                         ml_signals=signals, ml_references=[], exposure_margin=strongest,
                         ml_confidence=None if 'contract_exposure' in signals else round(best if signals else 1-best, 5),
                         unfair_score=round(best, 5), evidence=evidence if signals else '',
                         indian_risks=[]))
    link_liability(rows)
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
    # Only use explicit, unambiguous numbers as cross-section funding sources.
    duplicates = {ref.split(' (part ')[0] for ref, _ in clauses if ' (part ' in ref}
    sources = {}
    for i, row in enumerate(rows):
        ref, body = clauses[i]
        topic, matches = screen(body, ref, clauses[i-1] if i else None, sources)
        if ref not in duplicates and len(body) <= 500 and re.match(
                r'^(?:section\s+)?' + re.escape(ref) + r'(?:[.):\-]|\s)', body, re.I):
            sources[ref] = ' '.join(body.lower().split())
        if topic:
            row['topic'] = topic
        findings.extend(matches)
    by_ref = {r['reference']: r for r in rows}
    emitted = set()
    for topic, match in [*commercial_findings(clauses), *offer_findings(clauses)]:
        identity = (match['kind'], match['references'][-1])
        if identity in emitted:
            continue
        emitted.add(identity)
        by_ref[match['references'][-1]]['topic'] = topic
        findings.append(match)
    for row in rows:
        refs = row['ml_references']
        if not refs or any(f['kind'] in ('uncapped', 'liability_context', 'cap_exception')
                           and f['references'][-1] == row['reference'] for f in findings):
            continue
        message = ('The later clause may create an exception to an earlier liability limit.'
                   if len(refs) > 1 else 'This language may leave some liability outside a cap.')
        findings.append(finding('liability_context', 'medium', refs, message,
                                'Compare the scope of the limit and the exception. Check for a separate ceiling.'))
    # A model highlight on a supporting notice is not a second deadline risk.
    supports = {ref for f in findings if f['kind'] == 'inaccessible_notice'
                for ref in f['references'][:-1]}
    findings.sort(key=lambda f: LEVELS.index(f['level']), reverse=True)
    for row in rows:
        row['final_risk_level'] = row['ml_risk_level']
        if (row['reference'] in supports and row['ml_signals'] == ['contract_exposure']
                and re.search(r'\b(?:notice|messages?|communications?)\b', row['evidence'], re.I)
                and re.search(r'\b(?:received|served|delivered|delivery)\b', row['evidence'], re.I)):
            row['final_risk_level'] = 'needs_review'
    for f in findings:
        anchor = by_ref[f['references'][-1]]
        if f['kind'] == 'inaccessible_notice':
            anchor['topic'] = 'Notice and deadlines'
        if anchor['final_risk_level'] == 'needs_review' or LEVELS.index(f['level']) > LEVELS.index(anchor['final_risk_level']):
            anchor['final_risk_level'] = f['level']
        refs = ', '.join(f['references'])
        anchor['indian_risks'].append(f"{f['level'].title()} Risk: {f['message']} (Sections {refs}). {f['action']}")
    for row in rows:
        if row['final_risk_level'] == 'low' and row['topic'] == 'Unclassified':
            row['final_risk_level'] = 'needs_review'
        if row['final_risk_level'] == 'medium' and not row['indian_risks']:
            label = row['topic'] if row['topic'] != 'Unclassified' else 'Terms'
            reason = ('resembles clauses with one-sided obligations' if 'contract_exposure' in row['ml_signals']
                      else 'resembles potentially unfair online service terms')
            row['indian_risks'].append(f"Medium Risk: The wording in section {row['reference']} ({label}) {reason}. Check the highlighted text and exceptions.")
    high, medium = [sum(r['final_risk_level'] == level for r in rows) for level in ('high', 'medium')]
    unknown = sum(r['final_risk_level'] == 'needs_review' for r in rows)
    score = min(100, (70 + 10*(high-1) if high else 40 if medium else 0) + min(25, medium*5))
    summary = (f"{findings[0]['message']} " if findings else '') + (
        f'{high} high and {medium} medium review priorities across {len(rows)} sections. '
        f'Unclassified sections needing review: {unknown}. Experimental screening only. A human should verify the full agreement.')
    return dict(engine=VERSION, summary=summary, risk_score=score,
                risk_level='high' if high else 'medium' if medium else 'low',
                findings=findings, clause_results=rows)
