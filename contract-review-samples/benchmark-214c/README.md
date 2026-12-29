# JURY AI 2.1.4-pilot screening tests

## What the current engine caught

On the final ten fresh fictional contracts the app marked 11 of 13 target sections, plus four extra sections. The combined ML signals found three targets and flagged four extra sections. **Every protective document triggered a warning.** This pilot cannot reliably clear a contract, and its performance depends heavily on wording and rules.

A hit means the exact numbered section was marked Medium or High, even if the explanation was generic. Supporting clauses are scored as extras. Needs review counts as abstention. The app abstained on 27 of 50 rows including headings. The 13 targets were spread over seven contracts. The app reached at least one target in all seven, but it still missed two risks. The full app had 73.3% section precision and 84.6% recall on this small set.

| Document | App hits | Misses and extras |
|---|---|---|
| [Citron](01-Citron.txt) | 2, 4 | Missing clock-out pay and defective equipment costs both flagged |
| [Brass](02-Brass.txt) | 3, 4 | Extra flag on the transfer provision in 1, which supports the resignation consequence in 3 |
| [Oxbow](03-Oxbow.txt) | 4 | Missed repayment for instruction after exit by either side in 2 |
| [Saffron](04-Saffron.txt) | None expected | False alarm on employer-funded replacement in 3 |
| [Hanover](05-Hanover.txt) | 3, 4 | Closure linked to erasure, but the phrase about timing could also refer to the intervening sentence |
| [Rye](06-Rye.txt) | 3 | Missed open-ended returns of damaged inventory in 4 |
| [Verge](07-Verge.txt) | 3 | A rule linked the recall exception to the earlier ceiling |
| [Shale](08-Shale.txt) | 2, 4 | The reserve warning was generic |
| [Cove](09-Cove.txt) | None expected | False alarm on price changes requiring mutual agreement in 4 |
| [Bracken](10-Bracken.txt) | None expected | False alarm on payment independent of sponsor receipts in 2 |

The six employment targets yielded five app hits and one ML hit. Other agreements yielded six app hits out of seven and two ML hits. The new liability model contributed no direct hits on this batch. The explicit links across sections in Brass, Hanover, Rye and Verge came from rules.

## Test history

Each batch was written before its first run. These are targeted fictional English documents with author-written keys. The same author developed the checks and tests. The evaluator rejects exact normalized sentence matches against the synthetic exposure inputs. Closely related phrases and concepts can still occur. The keys identify intended issues, not a professional review of all terms. Only the **first run** column represents fresh documents for that stage. Replays after development are regression tests.

| Batch | Documents | First run app hits | First run extra sections | Current replay hits | Current extras | Current ML hits |
|---|---:|---:|---:|---:|---:|---:|
| [213](../benchmark-213/README.md) previous engine | 20 | 22/28 | 5 | 28/28 | 0 | 14/28 |
| [214](../benchmark-214/key.json) initial 2.1.4 | 20 | 21/26 | 6 | 24/26 | 3 | 12/26 |
| [214b](../benchmark-214b/key.json) final weights | 14 | 9/19 | 2 | 12/19 | 2 | 7/19 |
| [214c](key.json) final weights and rules | 10 | 11/13 | 4 | 11/13 | 4 | 3/13 |

- 213 originally missed equipment replacement, forced transfers, timekeeping, immediate deletion, payment dependency and subjective default. These now have named High findings. The retained-IP and appeal-access controls no longer alert.
- 214 missed an inaccessible appeal, loss of leave, unpaid rework and two liability exceptions on its first run. Three fair contracts triggered false alarms. After model and rule updates the remaining misses are Pond 4 and Larch 3. Extras are Westvale 1, Sundial 1 and Quartzline 1.
- 214b prompted wider handling of defects, scan failures and cap exceptions. The first run also missed Foxhill 4, Holloway 3 and Chestnut 4. Remaining misses are Windlass 4, Mintwood 3 and 5, Marble 4, Oriole 4 and Fernside 3 and 4. Both extra flags concern liability limits. In Earthen the new model connected the exception in 4 to the limit in 2. The original online-terms detector also highlighted the limit itself.
- 214c was created after these changes. No further model or screening changes were made against this set.

## Expert labels and limits

The [CUAD dataset](https://www.atticusprojectai.org/datasets/) supplies expert category labels. From 378 contracts we trained the new specialist on 5,914 excerpts. Across 94 separate contracts it identified 25 of 34 uncapped-liability excerpts with one false positive. The complete linking decision found 14 of 36 inferred positive pairs with two false links among 354 inferred negatives. These pair labels come from categories occurring in the same contract. They do not establish the direction of a reference or a legal relationship. This split informed model selection. See [training notes](../../contract-review-backend/training/README.md).

The employment exposure model still uses synthetic labels. Evaluation on professionally reviewed offers, commercial contracts and protective clauses from independent sources is needed before relying on any score.

## Replay

From contract-review-backend with backend requirements installed, run `python -m scripts.evaluate_pilot --set 214c`. Other supported set names are `213`, `214` and `214b`. The command runs the current local engine. The original run numbers above describe earlier versions. The fields named both include all ML signals and expert refers only to the CUAD liability detector. The app fields include rules.
