"""Local-only text analysis. No account, backend, or remote model required."""
import argparse
from html import escape
import json
from pathlib import Path
import sys

from .inference import review


def render(report, title):
    esc = escape
    cards, sections = [], []
    for item in report['findings']:
        refs = ' '.join(f'<a href="#s{esc(ref)}">{esc(ref)}</a>' for ref in item['references'])
        assumptions = ''.join('<li>'+esc(a)+'</li>' for a in item.get('calculation', {}).get('assumptions', []))
        cards.append(f"""<article class="{item['level']}"><small>{item['level']} priority</small>
            <h2>{esc(item['message'])}</h2><p>{esc(item['action'])}</p><ul>{assumptions}</ul>
            <nav>Evidence &nbsp; {refs}</nav></article>""")
    for row in report['clause_results']:
        level = row['final_risk_level']
        sections.append(f"""<section id="s{esc(row['reference'])}"><small>{esc(row['reference'])} &nbsp; / &nbsp;
            {esc(row['topic'])}</small> <b class="{level}">{level.replace('_', ' ')}</b>
            <p>{esc(row['clause_text'])}</p></section>""")
    return f"""<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
    <title>{esc(title)} · Jury AI</title><style>
    body{{background:#f5f5ee;color:#152e32;font:17px/1.6 system-ui,sans-serif;margin:auto;max-width:860px;padding:5vw}}
    small,nav,b{{font:700 13px/1.6 system-ui;letter-spacing:.09em;text-transform:uppercase}}
    h1{{font:normal clamp(35px,6vw,62px)/1.1 Georgia;margin:30px 0 14px}}
    h2{{font:normal 24px/1.35 Georgia;margin:10px 0}} article,section{{padding:24px;margin:18px 0;background:white;border-radius:10px}}
    article{{border-left:5px solid var(--ink)}} .high{{--ink:#ab3824}}.medium{{--ink:#905500}}.low{{--ink:#226657}}
    article small,b{{color:var(--ink)}}b{{float:right}}a{{color:#165957;background:#e0efeb;display:inline-block;padding:5px 12px;text-decoration:none;border-radius:6px}}
    section p{{white-space:pre-wrap;overflow-wrap:anywhere}}section:target{{outline:3px solid #1a756a}}
    ul{{font-size:14px}}footer{{margin-top:48px}}@media print{{section,article{{break-inside:avoid}}}}
    </style><header id="top"><small>Jury AI &nbsp; / &nbsp; Contract review &nbsp; / &nbsp; Evaluation</small>
    <h1>{esc(title)}</h1><p>{esc(report['summary'])}</p></header>
    {''.join(cards)}<h2>Source sections</h2>
    <p>Priorities combine an experimental classifier with written rules. A low priority does not establish safety.</p>
    {''.join(sections)}<footer><a href="#top">Back to top</a> &nbsp; {esc(report['engine'])} · Local report</footer></html>"""


def main():
    parser = argparse.ArgumentParser(description='Screen an English UTF-8 text contract locally.')
    parser.add_argument('file', type=Path)
    parser.add_argument('--html', type=Path, help='Write a new self-contained report including the contract text')
    args = parser.parse_args()
    try:
        with args.file.open(encoding='utf-8-sig') as stream:
            report = review(stream.read(250001))
        if args.html:
            with args.html.open('x', encoding='utf-8') as output:
                output.write(render(report, args.file.stem))
        else:
            sys.stdout.write(json.dumps(report, indent=2) + '\n')
    except (ValueError, OSError) as exc:
        parser.error(str(exc))


if __name__ == '__main__':
    main()
