import re
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile, Request
from fastapi.responses import JSONResponse
from jury_v2.inference import review
from models.schemas import AnalyzeContractResponse
from services.document_parser import MAX_TEXT_CHARS, extract_upload_text
from services.review_engine import analyze_contract_native
from services.indian_rules_enhanced import apply_indian_rules, compute_final_risk_score
from middlewares.security import enforce_rate_limit, limit_concurrency

router = APIRouter(prefix="/contract-review", tags=["contract-review"])


def _build_summary(clauses_analyzed: int, risky_clauses: int, clause_results: list[dict], base_summary: str) -> str:
    if clauses_analyzed == 0:
        return base_summary

    high = sum(1 for row in clause_results if row.get("final_risk_level") == "high")
    medium = sum(1 for row in clause_results if row.get("final_risk_level") == "medium")

    notes: list[str] = []
    for row in clause_results:
        for note in row.get("indian_risks", []):
            note_lower = note.lower()
            if "high risk" in note_lower or "medium risk" in note_lower:
                notes.append(note)
    if not notes:
        for row in clause_results:
            for note in row.get("indian_risks", []):
                notes.append(note)
    unique_notes = sorted(dict.fromkeys(notes), key=lambda n: not n.lower().startswith("high risk"))[:4]

    finding_text = "; ".join(unique_notes) if unique_notes else "No specific risk triggers matched"
    return (
        f"Analyzed {clauses_analyzed} clauses: {high} high-risk and {medium} medium-risk clauses. "
        f"Risky clauses identified: {risky_clauses}. Top findings: {finding_text}."
    )


def _run_v2(text: str, request_id: Optional[str]):
    try:
        report = review(text)
    except ValueError as exc:
        return JSONResponse(status_code=422, content={"success": False, "message": str(exc), "requestId": request_id})
    rows = report["clause_results"]
    structural = analyze_contract_native(text)
    found, missing = structural["key_clauses_found"], structural["missing_clauses"]
    if any(row["topic"] == "IP ownership" for row in rows):
        found.append("IP ownership")
    if "Parties" in missing and re.search(r"\bparties (?:and term|to this)\b", text, re.I):
        missing.remove("Parties")
        found.append("Parties")
    # Preserve the service's existing domain checks in addition to offline V2.
    for row in rows:
        notes = apply_indian_rules(row["clause_text"], text)
        # Generic reminders must not contradict an unresolved or flagged section.
        row["indian_risks"].extend(note.replace("Low Risk: ", "Check: ", 1) for note in notes)
        if any(n.lower().startswith("high risk") for n in notes):
            row["final_risk_level"] = "high"
        elif row["final_risk_level"] in ("low", "needs_review") and any(n.lower().startswith("medium risk") for n in notes):
            row["final_risk_level"] = "medium"
    # Missing boilerplate is a coverage question, independent of observed risk.
    agg = compute_final_risk_score(rows)
    unknown = sum(row["final_risk_level"] == "needs_review" for row in rows)
    count = agg["medium"] + agg["high"]
    # Keep the document band consistent with the strongest observed section.
    score = 0
    if agg["high"]:
        score = max(70, agg["score"])
    elif agg["medium"]:
        score = min(69, max(40, agg["score"]))
    verdict = "high" if score >= 70 else "medium" if score >= 40 else "low"
    summary = _build_summary(len(rows), count, rows, "")
    if unknown:
        summary += f" Unclassified sections needing manual review: {unknown}."
    if not count and missing:
        summary += f" Check missing context for {', '.join(missing)}."
    actions = [f["action"] for f in report["findings"]]
    if agg["high"]:
        actions.append("Consistency check: verify high-risk findings against all exceptions and schedules.")
    actions.extend(f"Check whether the document covers {item}." for item in missing)
    actions.extend(note for row in rows for note in row["indian_risks"])
    return AnalyzeContractResponse(
        requestId=request_id, high_risk_clauses=agg["high"], medium_risk_clauses=agg["medium"],
        low_risk_clauses=agg["low"], needs_review_clauses=unknown,
        data={"source": "ml", "engine": report["engine"], "findings": report["findings"]},
        summary=summary + " Experimental screening only. Verify the full agreement.",
        source="ml", document_type=structural["document_type"], risk_level=verdict, risk_score=score,
        key_clauses_found=found, missing_clauses=missing, suggestions=list(dict.fromkeys(actions))[:25],
        clause_results=rows, clauses_analyzed=len(rows), risky_clauses=count,
    )


@router.post("/analyze", response_model=AnalyzeContractResponse)
def analyze_contract(
    request: Request,
    contract_text: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    _rate_limit_guard: None = Depends(enforce_rate_limit),
    _concurrency_guard: None = Depends(limit_concurrency),
):
    request_id = getattr(request.state, "request_id", None)
    if not contract_text and not file:
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "message": "Provide either `contract_text` or `file`",
                "data": None,
                "requestId": request_id,
            }
        )

    extracted_text = contract_text or ""

    if file is not None:
        try:
            file_text = extract_upload_text(file)
        except ValueError as error:
            return JSONResponse(
                status_code=400,
                content={
                    "success": False,
                    "message": str(error),
                    "data": None,
                    "requestId": request_id,
                },
            )
        extracted_text = f"{extracted_text}\n{file_text}".strip()

    if len(extracted_text) > MAX_TEXT_CHARS:
        return JSONResponse(status_code=413, content={
            "success": False, "message": "Contract exceeds analysis length limit", "requestId": request_id
        })

    if not extracted_text.strip():
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "message": "Could not extract readable contract text",
                "data": None,
                "requestId": request_id,
            }
        )

    return _run_v2(extracted_text, request_id)
