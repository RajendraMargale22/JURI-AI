"""Replay the pilot benchmarks without a network connection."""
import json
from pathlib import Path
import re
from collections import Counter

from jury_v2.inference import predict, split
from routes.contract_review import _run_v2

ROOT = Path(__file__).resolve().parents[2] / 'contract-review-samples/benchmark-213'


def normalize(text):
    return ' '.join(re.findall(r'[a-z]+|\d+', text.lower()))


def evaluate(upload=None, root=ROOT):
    key = json.loads((root / 'key.json').read_text())
    training = Path(__file__).resolve().parents[1] / 'training'
    pairs = (training / 'contrast.txt').read_text().splitlines()
    inputs = [text for pair in pairs for text in pair.split('|')[1:]]
    inputs += (training / 'routine.txt').read_text().splitlines()
    known = set(map(normalize, inputs))
    groups = {'Employment': Counter(), 'Other': Counter(), 'All': Counter()}
    for name, case in key.items():
        text = (root / (name + '.txt')).read_text(encoding='utf8')
        for sentence in re.split(r'(?<=[.?!])\s+|\n+', text):
            if normalize(sentence) in known:
                raise ValueError('Training overlap: ' + name)
        raw = predict(list(split(text)))  # No rule logic, model signals only.
        report = _run_v2(text, None).model_dump() if upload is None else upload[name]
        rows = report['clause_results']
        assert [(r['reference'], r['ml_signals']) for r in raw] == [(r['reference'], r['ml_signals']) for r in rows]
        group = groups['Employment' if case['type'] == 'Employment' else 'Other']
        target = set(case['labels'])
        selected = {
            'old': {r['reference'] for r in raw if 'online_terms' in r['ml_signals']},
            'new': {r['reference'] for r in raw if 'contract_exposure' in r['ml_signals']},
            'expert': {r['reference'] for r in raw if 'liability_context' in r['ml_signals']},
            'both': {r['reference'] for r in raw if r['ml_signals']},
            'app': {r['reference'] for r in rows if r['final_risk_level'] in ('medium', 'high')},
        }
        print(name, 'target', sorted(target), 'ML', sorted(selected['both']), 'app', sorted(selected['app']),
              'missed', [case['labels'][ref] for ref in sorted(target-selected['app'])])
        for g in (group, groups['All']):
            g.update(docs=1, references=len(rows), truth=len(target), controls=int(not target),
                     risky_docs=int(bool(target)), pending=sum(r['final_risk_level']=='needs_review' for r in rows))
            for mode, refs in selected.items():
                g[mode+'_hit'] += len(refs & target)
                g[mode+'_extra'] += len(refs - target)
                g[mode+'_alarms'] += int(bool(refs) and not target)
                g[mode+'_found_docs'] += int(bool(refs & target))
    for group, g in groups.items():
        print(group, dict(g))
    return groups


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--set', choices=['213','214','214b','214c'], default='213')
    args = parser.parse_args()
    evaluate(root=ROOT.with_name('benchmark-' + args.set))
