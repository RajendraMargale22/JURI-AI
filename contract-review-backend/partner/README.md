# Jury AI · Contract review V2.1

Evaluation build for Agensi AI. Start with the two HTML reports in this folder. Open them in any browser after extracting the ZIP. They are self-contained, with no network requests. Click a section number to verify the language behind a finding.

## Try the comparison

Both fictional agreements include a fixed 1,800 GB archive, 2,000 GB allowance and a six-hour export. In section 9, one word changes the billing outcome.

* **Archive A** assigns the transfer workspace to the Customer. Counting both copies for even one metered hour sets the peak at 3,600 GB. The 1,600 GB overage at INR 4 per GB per month over 12 months could add INR 76,800 to the INR 120,000 base fee. The estimated total is INR 196,800 before taxes.
* **Archive B** assigns the workspace to the Provider. The extra copy falls outside the customer meter. Both contracts still flag an exception to the liability limit.
* **Renewal** demonstrates a cancellation deadline that passes before the only channel opens and before the new price is disclosed.

These are designed demonstrations. The calculations and timing checks use explicit rules. The classifier alone cannot infer the charge.

## Run your own English text locally

Use 64-bit Python 3.12. Extract the ZIP first. In Windows PowerShell from the extracted folder, run

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m jury_v2 samples/Archive-A.txt --html my-report.html
```

On macOS or Linux, run

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m jury_v2 samples/Archive-A.txt --html my-report.html
```

Open my-report.html in a browser. Replace the input path with another UTF-8 .txt file. Pick a new output filename for each run. Omit --html and its path for JSON on standard output. Dependencies require an internet connection for initial installation. Model inference runs locally on the CPU. No external API, account, or credentials are required.

Reports and JSON include the supplied text. Protect them just like the original contract. Use fictional or approved, redacted inputs for the pilot.

## Evidence and limits

* A linear SVM uses hashed word and two-word features for 12 clause families. It was trained on 5,747 excerpts from 377 CUAD contracts. On 1,543 excerpts from 94 separate contracts, closed-set accuracy was 90.4% and macro F1 was 91.5%. Cross-document duplicates and ambiguous labels were excluded after normalization. The test measured topic classification on selected labeled excerpts. Full-document extraction, the runtime abstention threshold and legal risk detection were outside that test.
* A second linear SVM detects wording associated with potentially unfair consumer terms. It was trained on 5,415 distinct LexGLUE UNFAIR-ToS sentences, including 618 positives. We used 2,238 separate validation sentences for sigmoid calibration and threshold selection. On 1,557 held-out sentences it flagged 127 of 167 positives and 49 of 1,390 unmarked sentences. Precision was 72.2%, recall 76.0%, positive-class F1 74.1%. Excerpts, formatting and the surrounding contract can affect predictions.
* The detector looks for any of eight annotated types. It provides a review prompt. Its output cannot establish legal fairness, enforceability, or general commercial severity. The highest sentence score can flag the section for medium review. High priorities require explicit checks. Real contracts may involve additional risks, especially outside online consumer agreements. The diagnostic covers individual sentences only.
* The exposure SVM uses 456 synthetic examples including 145 positive clauses. Its cutoff uses predictions on held-out families during development. No expert reviewed those labels.
* The liability model learns clause categories from 5,914 CUAD excerpts in 378 contracts. It searches for a possible exception to the nearest preceding limit within six sections. Same-contract pair labels are inferred from category annotations. The model does not establish an actual legal connection. On 390 comparison pairs from 94 other contracts, the combined decision retrieved 14 of 36 inferred pairs and flagged two additional pairs. We used these results to compare candidate settings.
* On ten fresh fictional documents, all ML signals combined highlighted 3 of 13 intended sections and four extra sections. The full host app with rules found 11 of 13 with four extra flags, including a warning in every protective document. The standalone build differs from the host app. These small, author-labeled tests do not establish deployment accuracy.
* The standalone score is a screening heuristic. It starts at 0 for no flags, 40 for medium, or 70 for high, with adjustments for additional flags. The host application also applies its existing regional rules and scoring. Scores can differ. See jury_v2/model for the model metadata and development reports.
* This pilot handles English text up to 250,000 characters and 1,024 sections. Unsupported phrasing, definitions, date conventions, negations, amendments, missing context, unfamiliar currencies and exceptions can lead to incorrect or missed findings. Confirm the cited sections and assumptions. A low score is not approval to sign.
* This is a technical evaluation for assisted review. Human review of the full contract remains essential. Commercial deployment needs separate validation on representative, independently annotated agreements and review of data rights and applicable licenses.

See NOTICE.txt for model and data credits.
