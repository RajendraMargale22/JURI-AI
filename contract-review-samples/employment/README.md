# Employment offer screening report

Update for 2.1.3. These 33 letters are now regression cases. See the [new benchmark](../benchmark-213/README.md) for fresh results.

JURY AI 2.1.2-pilot was checked with 33 fictional English offer letters. The first 29 were used for development and regression testing. The last four were written after the rules were frozen. All 33 were submitted as text uploads to the local review API. The authenticated browser test ran separately.

| Evaluation | Expected risks found | Fair offers flagged |
|---|---:|---:|
| 2.1.1 baseline on the first 21 letters | 2/35 | 0/6 |
| 2.1.2 on the same 21 after development | 35/35 | 0/6 |
| 2.1.2 on all 29 development letters | 50/50 | 0/8 |
| 2.1.2 on the four fresh letters | 5/8 | 0/1 |

A match requires both the right risk category and the expected section references. A High document score alone earns no credit. The [development key](expected.json) and [fresh evaluation key](holdout/expected.json) were defined before the respective runs. The first 21 cases are included in the 29. Two later development batches scored 6/9 and 4/6 on first exposure before further fixes. The latter batch also exposed a false non-compete warning from the words “after termination” alone.

## What the last batch revealed

| Letter | Caught | Missed and section result |
|---|---|---|
| [Finch](holdout/30-Finch.txt) | Workshops restart the service commitment | Section 4, Needs review. A passive buyback clause uses the original purchase price even if the appraisal is higher. |
| [Tamarind](holdout/31-Tamarind.txt) | Indefinite commercial voice use and deletion of private device contents | Section 4, Low. The employer could inspect cloud backups of other household members. |
| [River](holdout/32-River.txt) | Retroactive commission changes and indefinite withholding of final pay | Sections 3 and 4, Needs review. Dispute notices count as delivered to an inaccessible inbox and the worker has only 24 hours to object. |
| [Ash](holdout/33-Ash.txt) | No flags, as expected | No planted risk. |

The model alone generated zero Medium or High flags on these offers. The findings came from rules. All letters with planted risks reached 70/100, including the three with missed risks. The score is a priority band with a High floor of 70. It cannot tell you how complete the review is. A zero means no risk trigger matched.

These examples were authored for software testing and have no independent expert labels. The four fresh letters are too few to estimate performance on real contracts. Keep them separate from development examples. If used to tune later versions, retire them as a fresh evaluation and create a new set.

## Reproduce

From `contract-review-backend` with the project dependencies installed, run `python -m scripts.evaluate_offers`. It replays the text through the local scoring path, prints missed and extra findings, and does not contact an external service. Run `python -m pytest -q` for regression checks. To test the UI, upload one of the linked text files at [Contract review](http://localhost:3000/contract-review) and inspect the section references.

The [rule library](../../contract-review-backend/jury_v2/offer_rules.py) contains 15 additional screening rules. Existing training repayment and IP ownership checks remain in [employment.py](../../contract-review-backend/jury_v2/employment.py). The text examples and answer keys are used only for testing.
