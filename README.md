# JURY AI

JURY AI is a legal document workspace for reviewing contracts, comparing drafts and preparing questions for a lawyer. It also includes a retrieval-based legal chatbot, a template library and tools for managing user and lawyer accounts.

**Contract Review · 2.1.4-pilot** · [Try a sample](#try-a-sample) · [Run the web app](#run-the-web-app) · [Review the results](#evaluation) · [Run tests](#run-tests)

## What the reviewer does

Paste English contract text or upload a PDF, DOCX, TXT or Markdown file up to 10 MB. The web app highlights clauses, links findings to source sections and suggests questions to raise. Use the revision check to compare a second draft.

Consider this [fictional employment offer](contract-review-samples/benchmark-214c/02-Brass.txt).

| Section | Contract wording |
| --- | --- |
| 1 | The company can transfer you to its warehouse in another region without consent. |
| 3 | Refusal to accept that transfer is treated as resignation. |

The reviewer links sections 1 and 3 and marks the combined condition **High**. A useful follow-up question is “If I cannot relocate, can I decline without being recorded as having resigned?” The report also flags the separate commission forfeiture in section 4.

Review priorities help decide what to read first. **Needs review** means the engine could not confidently classify a section. A low score or an empty list of findings does not establish that a contract is safe to sign. Have a qualified professional review the full agreement.

## Try a sample

The standalone reviewer uses bundled model weights and runs locally on a CPU. After installing dependencies, it can produce a report without MongoDB, a web server or an API key.

From a new checkout, use Python 3.12 and run these commands in PowerShell. The clone command selects the branch containing this pilot.

```powershell
git clone --branch feature/jury-workspace-contract-review https://github.com/RajendraMargale22/JURI-AI.git
Set-Location JURI-AI
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r contract-review-backend\partner\requirements.txt
Set-Location contract-review-backend
..\.venv\Scripts\python.exe -m jury_v2 ..\contract-review-samples\benchmark-214c\02-Brass.txt --html ..\brass-review.html
Set-Location ..
```

Open `brass-review.html` in a browser. The command requires a new output filename on each run. Omit `--html ..\brass-review.html` to print JSON. The standalone command accepts UTF-8 text files and omits the web app's additional regional checks.

On macOS or Linux, use `python3.12 -m venv .venv`, the interpreter under `.venv/bin/python` and forward slashes in paths. See the [standalone guide](contract-review-backend/partner/README.md) for more examples.

**Privacy** — HTML and JSON reports include the supplied text. Keep reports and credentials out of Git. Use [fictional samples](contract-review-samples/) when demonstrating the app. The chatbot can send queries to configured external providers.

## Run the web app

Use Node.js **22.12 or newer**, npm, Python **3.12** and a reachable MongoDB instance. The Windows launcher starts four services.

| Component | Local address | Responsibility |
| --- | --- | --- |
| [React and Vite](jury-ai-app/frontend/) | [localhost:3000](http://localhost:3000) | Workspace, draft comparison, templates and administration |
| [Express API](jury-ai-app/backend/) | [localhost:5000/api/health](http://localhost:5000/api/health) | Authentication, MongoDB access and authenticated review requests |
| [Chatbot](chatbot-backend/) | [localhost:8000/health/](http://localhost:8000/health/) | Document retrieval with Pinecone and answers using Gemini or Groq |
| [Contract reviewer](contract-review-backend/) | [localhost:8001/health](http://localhost:8001/health) | Document extraction, local models and rule-based screening |

### 1. Install dependencies

Run from the repository root in PowerShell. If you already tried the sample, reuse the virtual environment.

```powershell
if (-not (Test-Path .venv)) { py -3.12 -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r chatbot-backend\requirements.txt -r contract-review-backend\requirements.txt
npm ci --prefix jury-ai-app/backend
npm ci --prefix jury-ai-app/frontend
```

### 2. Configure local services

- Copy [the backend example](jury-ai-app/backend/.env.example) to `jury-ai-app/backend/.env` if that file does not exist. Set `NODE_ENV=development`, a working `MONGODB_URI` and a private random `JWT_SECRET` of at least 32 characters. Replace example secrets. Configure SMTP to test password reset emails.
- For a new local review setup, leave `CONTRACT_REVIEW_API_KEY` blank and use the default local review URL. The [pairing script](setup_local_review.py) creates a shared service key in both backend environment files. Keep this key out of frontend settings.
- For chatbot retrieval, configure `GOOGLE_API_KEY`, `PINECONE_API_KEY` and `PINECONE_INDEX_NAME` in `chatbot-backend/.env`. The index must contain compatible embeddings. The default Google embedding configuration uses 768 dimensions. A configured Groq key can supply the language model.
- Consult [the frontend example](jury-ai-app/frontend/.env.example) if you need to override service URLs or configure sign-in providers.

### 3. Launch and verify

```powershell
.\start_all.bat
```

Keep the service windows open. Once MongoDB connects, sign in and open [Contract Review](http://localhost:3000/contract-review). Choose **Try an example** and then **Analyze contract**. This exercises the authenticated path through `POST /api/contract-review/analyze`.

If the app returns **503** while the review health endpoint is working, check the connection between the Express API and the reviewer. Run `.\.venv\Scripts\python.exe .\setup_local_review.py` from the root and restart both backends. The script stops if existing keys disagree. See the [startup guide](HOW_TO_START.md) for individual service commands.

## How screening works

1. **Split and classify.** The engine separates sections, keeps their references and scores individual sentences for potentially unfair online terms and one-sided obligations.
2. **Link evidence.** A model trained on CUAD liability categories checks a possible exception against the nearest predicted liability limit within six earlier sections. The model learns from inferred pairs. Experts labelled the individual categories, not the links.
3. **Apply explicit checks.** Rules cover situations such as forced transfers, payroll deductions, equipment costs, broad IP claims, immediate data deletion and payment dependent on a third party. Some checks combine conditions across sections.
4. **Report priorities.** The app combines the signals and shows supporting text, source references and suggested follow-up questions. The score is a review priority, not a probability of harm.

The liability models used 5,914 excerpts from 378 contracts. The general exposure model uses 456 synthetic examples. Employment-specific screening still relies on rules and synthetic examples. See [training and reproduction](contract-review-backend/training/README.md) and [dataset attribution](contract-review-backend/partner/NOTICE.txt).

## Evaluation

The final pilot check used ten previously unseen **fictional** agreements. Seven contained 13 target sections and three were protective controls. A hit required a Medium or High flag on the exact target section.

| Method | Employment targets | Other targets | All targets | Extra flags |
| --- | ---: | ---: | ---: | ---: |
| ML signals alone | 1/6 | 2/7 | 3/13 | 4 |
| Full app with rules | 5/6 | 6/7 | 11/13 | 4 |

**All three protective agreements received a false alarm.** The fourth extra flag was on a supporting transfer clause. The app missed repayment for instruction after leaving a job and an obligation to refund damaged or unsold inventory.

These small, author-labelled tests measure section retrieval. They do not validate the legal interpretation or predict performance on real customer agreements. The [full evaluation report](contract-review-samples/benchmark-214c/README.md) separates first attempts from later regression runs and lists each miss.

## Run tests

With the full Python dependencies installed, run from the repository root.

```powershell
.\.venv\Scripts\python.exe -m pip install pytest httpx
Set-Location contract-review-backend
..\.venv\Scripts\python.exe -m pytest -q
..\.venv\Scripts\python.exe -m scripts.evaluate_pilot --set 214c
Set-Location ..
```

Use `213`, `214` or `214b` to replay an earlier batch. These commands use the current engine. For the web app, run `npm run build --prefix jury-ai-app/backend` and `npm run build --prefix jury-ai-app/frontend` to check both builds.

## Project resources

- [System diagrams](SYSTEM_DIAGRAMS.md) · [MongoDB architecture](MONGODB_ARCHITECTURE.md) · [Template system](TEMPLATE_SYSTEM_ARCHITECTURE.md)
- [Authentication guide](AUTHENTICATION_GUIDE.md) · [Secret rotation runbook](SECRET_ROTATION_RUNBOOK.md) · [Security checklist](SECURITY_ROTATION_CHECKLIST.md)
- [Project book](JURY_AI_Project_Book_Final.md) · [Research paper](JURI_AI_Research_Paper.md) · [Contributors](https://github.com/RajendraMargale22/JURI-AI/graphs/contributors)
