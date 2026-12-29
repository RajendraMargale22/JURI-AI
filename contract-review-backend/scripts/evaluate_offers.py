"""Replay the fictional employment cases locally. No account or network required.

Run from contract-review-backend with python -m scripts.evaluate_offers.
"""
import json
from pathlib import Path

from routes.contract_review import _run_v2

ROOT = Path(__file__).resolve().parents[2] / 'contract-review-samples' / 'employment'


def evaluate(folder):
    key = json.loads((folder / 'expected.json').read_text(encoding='utf8'))
    hits = risks = controls = alarms = model_flags = 0
    print(f'\n{folder.name} ({len(key)} offers)')
    for name, expected in key.items():
        text = (folder / (name + '.txt')).read_text(encoding='utf8')
        report = _run_v2(text, None)
        found = {(f['kind'], tuple(sorted(map(str, f['references'])))) for f in report.data['findings']}
        truth = {(kind, tuple(sorted(map(str, refs)))) for kind, refs in expected.items()}
        model_flags += sum(c.ml_risk_level != 'low' for c in report.clause_results)
        hits += len(truth & found)
        risks += len(truth)
        controls += int(not expected)
        alarms += int(not expected and report.risky_clauses > 0)
        print(f'{name:16} {report.risk_score:3}/100   {len(truth & found)}/{len(truth)} matched')
        for label, cases in [('missed', truth - found), ('extra', found - truth)]:
            for kind, refs in sorted(cases):
                print(f"  {label} {kind} in {', '.join(refs)}")
    print(f'{hits}/{risks} expected findings with matching references. '
          f'{alarms}/{controls} control letters flagged. {model_flags} ML flags.')


if __name__ == '__main__':
    evaluate(ROOT)
    evaluate(ROOT / 'holdout')
