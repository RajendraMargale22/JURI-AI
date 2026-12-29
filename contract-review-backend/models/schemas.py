from pydantic import BaseModel, Field
from typing import List, Literal, Optional, Dict, Any


class ClauseResult(BaseModel):
    topic: Optional[str] = None
    reference: Optional[str] = None
    unfair_score: float = Field(ge=0, le=1)
    evidence: str
    clause_text: str
    ml_risk_level: Literal["low", "medium", "high"]
    ml_confidence: Optional[float] = Field(default=None, ge=0, le=1)
    ml_signals: List[Literal["online_terms", "contract_exposure", "liability_context"]]
    ml_references: List[str]
    exposure_margin: Optional[float] = None
    ml_source: Literal["ml"]
    indian_risks: List[str]
    final_risk_level: Literal["low", "medium", "high", "needs_review"]


class AnalyzeContractResponse(BaseModel):
    success: bool = True
    message: str = "Contract analysis completed"
    requestId: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    summary: str
    document_type: str
    risk_level: Literal["low", "medium", "high"]
    risk_score: int = Field(ge=0, le=100)
    key_clauses_found: List[str]
    missing_clauses: List[str]
    suggestions: List[str]
    clauses_analyzed: int = 0
    risky_clauses: int = 0
    high_risk_clauses: int = 0
    medium_risk_clauses: int = 0
    low_risk_clauses: int = 0
    needs_review_clauses: int = 0
    clause_results: List[ClauseResult] = []
    source: Literal["ml"]


class HealthResponse(BaseModel):
    success: bool = True
    message: str = "Health check successful"
    requestId: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    status: str
    service: str
    version: str
