# Contract Review Backend

## V2 pilot

The default engine loads the bundled CPU models from `jury_v2/model` at startup. See the [model evaluation](partner/README.md), [training instructions](training/README.md) and [notices](partner/NOTICE.txt). No separate model download is needed for inference. Install the current requirements and restart the service after upgrading. Health reports `data.engine` and analysis returns `source=ml`, per-clause topics and `data.findings` with section references.

The only runtime engine is Jury AI V2.1. It loads two numeric classifiers with pickle disabled and validates their shapes and values at startup. Historical model paths and engine switches are ignored. Missing artifacts stop startup. The API retains authentication and regional checks. The standalone partner package has separate scoring.

## Structure

- main.py starts FastAPI and loads the models.
- routes/contract_review.py handles uploads, text and the authenticated review response.
- jury_v2 contains the topic classifier, consumer-term detector and cross-section checks.
- services/document_parser.py reads PDF, DOCX, Markdown and text.
- services/indian_rules_enhanced.py adds regional checks and scoring to the web app.
- models/schemas.py defines the API responses.

## Run

```bash
cd contract-review-backend
python -m pip install -r requirements.lock.txt
chmod +x start.sh
./start.sh
```

If you get `externally-managed-environment`, use the project virtual environment (`.venv`) and avoid system `pip`.

Service URL: `http://localhost:8001`

## Evaluation & quality checks

Run syntax checks for core files:

```bash
cd contract-review-backend
make compile
```

Run evaluation on labeled dataset (sample included):

```bash
cd contract-review-backend
make eval
```

Generate and evaluate a larger 120-case dataset:

```bash
cd contract-review-backend
make eval-large
```

Default inputs/outputs:
- dataset: `scripts/eval_dataset.sample.json`
- report: `scripts/eval_report.json`
- large generated dataset: `scripts/eval_dataset.120.json`
- large report: `scripts/eval_report.120.json`

Override at runtime:

```bash
make eval DATASET=scripts/my_eval_dataset.json REPORT=scripts/my_eval_report.json
```

## API

- `GET /health`
- `POST /contract-review/analyze`
  - form field `contract_text` (optional)
  - file field `file` (optional)
  - one of them is required
  - returns contract-level risk + clause-level analysis (`clause_results`)
