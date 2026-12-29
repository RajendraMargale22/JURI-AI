# Contract screening benchmark | 2.1.3-pilot

The updated app flagged 22 of 28 target sections. The new classifier alone found 14, including risks in supplier, lease, loan and consulting agreements. Both protective employment letters generated unnecessary warnings. This remains an experimental aid for human review.

## Fresh test

I wrote 20 fictional English documents and a [section-level answer key](key.json) after fixing the training inputs, cutoff and screening logic. The first eight are employment offers. The rest cover software subscriptions, leases, consulting, confidentiality, supply and lending. No normalized full sentence from the new risk training files was reused. Similar subject matter, wording and clause structures remain possible. One author created both training and evaluation materials. These are synthetic cases without independent professional labels.

All files were uploaded to the local 2.1.3 review API and replayed locally. A matching section gets one hit when it is flagged Medium or High. A different section gets no credit even if it is related. Needs review is counted as abstention. A match tests whether the reviewer was directed to the right section, not whether the model understood the legal consequences. The ML columns come from predictions before any rules. The application adds explicit checks and domain rules.

| Test subset | Target sections | Old online-terms model | New classifier | Full app | Extra flags, new / app |
|---|---:|---:|---:|---:|---:|
| 8 employment offers | 12 | 0 | 4 | 9 | 4 / 4 |
| 12 other contracts | 16 | 1 | 10 | 13 | 1 / 1 |
| All 20 | 28 | 1 | 14 | 22 | 5 / 5 |

The two ML models together matched the new classifier in this test. The old model's one hit overlapped. New classifier precision was 14/19 (73.7%) with 50.0% recall. The app had 22/27 (81.5%) precision and 78.6% recall. The app flagged at least one target in each of the 14 risky documents, which masks six missed risks. Only 12 of 28 targets had structured findings with risk-specific descriptions and actions. Other hits include generic ML warnings or legacy rule notes. One legacy deposit note incorrectly suggested discretionary forfeiture even though the trigger was a single late payment.

The program marked 85 of 120 rows as Needs review, including headings. A low score or absence of a specific flag does not clear a document. The table below identifies all misses and off-target alerts.

## Misses and extra warnings

| Document | Issue |
|---|---|
| [Dune](02-Dune.txt) §4 | Employee must replace faulty tools despite having no responsibility. |
| [Mica](05-Mica.txt) §3 | Failure to report to the new depot counts as abandoning the job. The system highlighted the relocation right in §2 instead. |
| [Spruce](06-Spruce.txt) §3 | Pay is lost for a missing time entry even during an outage. |
| [Baytree](10-Baytree.txt) §4 | Data disappears on expiry without an export window. |
| [Sage](14-Sage.txt) §2 | The consultant waits indefinitely for the agency's customer to pay. |
| [Alder](19-Alder.txt) §2 | The bank can declare default on a prediction of future trouble. |
| [Brook](07-Brook.txt) §5 and [Amber](08-Amber.txt) §4 | False alarms on retained creative rights and continued access for objections. Each fair offer scored 40. |

Two other extra flags are supporting references. [Kindlewood](03-Kindlewood.txt) §2 establishes notice delivery and [Northbank](09-Northbank.txt) §2 establishes automatic renewal. The key scores the operative conflict in §4 of each letter. Including Mica's §2, three of five extra flags supplied context, while two were clear false positives. Four other fair contracts received zero flags.

## Reproduce

From `contract-review-backend`, run `python -m scripts.evaluate_pilot`. Inspect [the scorer](../../contract-review-backend/scripts/evaluate_pilot.py) and [training process](../../contract-review-backend/training/README.md). The new model's SHA-256 is `7743BB13E312BE0F65F06057A38794C1095735568CC707C3468F3BC13708A754`. Keep this set separate from training and threshold selection. Use new material if adapting future models to any of these failures.

## Earlier regression set

The former employment holdout now doubles as a regression set. Its buyback, household access and blocked-notice cases have explicit checks. It reached 8/8 structured findings, up from 5/8. That improvement is excluded from the fresh test above.
