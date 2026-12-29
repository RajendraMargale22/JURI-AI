"""From the backend root run python -m scripts.build_partner. Only explicit paths are shared."""
import hashlib
from pathlib import Path
import zipfile

from jury_v2.inference import review
from jury_v2.__main__ import render

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT.parent / 'dist'
PARTNER = ROOT / 'partner'
SAMPLES = ROOT.parent / 'contract-review-samples'
RUNTIME = (
    '__init__.py', '__main__.py', 'features.py', 'inference.py', 'interactions.py', 'employment.py', 'offer_rules.py',
    'exposure.py', 'context.py', 'commercial.py',
    'model/context.json', 'model/context.npz',
    'model/exposure.json', 'model/exposure.npz',
    'model/unfair.json', 'model/unfair.npz',
    'model/topics.json', 'model/topics.npz',
)


def build():
    DEST.mkdir(exist_ok=True)
    package = DEST / 'Jury-AI-V2-Agensi-Evaluation.zip'
    files = {}
    for name in RUNTIME:
        key = 'jury_v2/' + name
        files[key] = (ROOT/key).read_bytes()
    for name in ['README.md', 'requirements.txt', 'NOTICE.txt']:
        files[name] = (PARTNER/name).read_bytes()
    for sample in (SAMPLES/'Archive-A.txt', SAMPLES/'Archive-B.txt', PARTNER/'Renewal.txt'):
        text = sample.read_text(encoding='utf-8-sig')
        if 'Fictional' not in text:
            raise ValueError(f'Expected fictional sample {sample.name}')
        files['samples/' + sample.name] = text.encode()
        report = review(text)
        print(sample.stem, report['risk_level'], [f['kind'] for f in report['findings']])
        html = render(report, sample.stem).encode()
        files[sample.stem + '.html'] = html
        (DEST / (sample.stem + '.html')).write_bytes(html)
    files['SHA256SUMS.txt'] = ''.join(
        f'{hashlib.sha256(blob).hexdigest()}  {name}\n' for name, blob in sorted(files.items())
    ).encode()
    with zipfile.ZipFile(package, 'w', compression=zipfile.ZIP_DEFLATED) as output:
        for name, blob in files.items():
            output.writestr(name, blob)
    print(package.name, package.stat().st_size, hashlib.sha256(package.read_bytes()).hexdigest())


if __name__ == '__main__':
    build()
