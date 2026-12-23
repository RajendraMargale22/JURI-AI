
import asyncio
import re
from datetime import datetime, timedelta, timezone
import time
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError, PyMongoError
from starlette.concurrency import run_in_threadpool

from config.mongodb import check_mongodb_health, get_analytics_summary, get_db, get_user_query_history
from config.mongodb import store_legal_query, update_query_feedback
from logger import logger
from middlewares.auth import Identity, require_admin, require_user
from modules.async_processor import KNOWLEDGE_NAMESPACE, published_document_ids
from modules.document_text import extract_document_text, read_document
from modules.model_cache import get_cached_embedding_model, get_cached_pinecone_index
from utils.response_envelope import error_response, success_payload

router = APIRouter()
User = Annotated[Identity, Depends(require_user)]
Admin = Annotated[Identity, Depends(require_admin)]
MAX_QUESTION_CHARS = 2000
MAX_ATTACHMENT_CONTEXT = 30_000
MAX_CONCURRENT_REQUESTS = 4
_slots = asyncio.Semaphore(MAX_CONCURRENT_REQUESTS)


def _reserve_quota(identity: Identity) -> bool:
    db = get_db()
    if db is None:
        raise RuntimeError("Query storage unavailable")
    now = datetime.now(timezone.utc)
    minute = int(now.timestamp()) // 60
    quota = db["chatbot_quota"]
    key = {"_id": f"{identity.user_id}:{minute}"}
    try:
        result = quota.find_one_and_update(
            key, {"$inc": {"count": 1}, "$setOnInsert": {"expiresAt": now + timedelta(minutes=2)}},
            upsert=True, return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        result = quota.find_one_and_update(key, {"$inc": {"count": 1}}, return_document=ReturnDocument.AFTER)
    return result is not None and result["count"] <= identity.chat_rate_limit


def _answer_question(question: str, attachment: str | None):
    from langchain_core.documents import Document
    from langchain_core.retrievers import BaseRetriever
    from pydantic import Field
    from modules.llm import get_llm_chain
    from modules.query_handlers import query_chain

    vector = get_cached_embedding_model().embed_query(question)
    matches = get_cached_pinecone_index().query(
        vector=vector, top_k=12, include_metadata=True, namespace=KNOWLEDGE_NAMESPACE
    ).get("matches", [])
    available = published_document_ids([row["metadata"]["document_id"] for row in matches
                                        if row.get("metadata", {}).get("document_id")])
    sources = []
    retrieval_score = None
    for row in matches:
        meta = row.get("metadata", {})
        if not meta.get("text") or meta.get("document_id") not in available:
            continue
        if retrieval_score is None:
            retrieval_score = float(row["score"])
        sources.append({"source": f"KB {meta['document_id'][:12]}, chunk {meta['chunk']}",
                        "text": meta["text"]})
        if len(sources) >= 5:
            break
    if attachment:
        sources.insert(0, {"source": "Your attachment", "text": attachment})

    if not sources:
        return "I could not find supporting material in the knowledge base. Try a more specific question or attach the relevant document.", [], None

    class RetrievedDocuments(BaseRetriever):
        docs: list[Document] = Field(default_factory=list)

        def _get_relevant_documents(self, query: str) -> list[Document]:
            return self.docs

    documents = [Document(page_content=f"[{index}] {source['source']}\n{source['text']}")
                 for index, source in enumerate(sources, 1)]
    answer = query_chain(get_llm_chain(RetrievedDocuments(docs=documents)), question)["response"]
    citations = {int(number) for number in re.findall(r"\[([0-9]{1,2})\]", answer)}
    if not citations or not citations <= set(range(1, len(sources) + 1)):
        answer = "I could not verify an answer against the available sources. Try refining the question or providing the relevant document."
    public_sources = [{"id": index, "source": item["source"], "snippet": item["text"][:220]}
                      for index, item in enumerate(sources, 1)]
    return answer, public_sources, retrieval_score


@router.post("/ask/")
async def ask_question(
    request: Request, identity: User, question: str = Form(...), file: UploadFile | None = File(None)
):
    if not identity.chat_enabled:
        return error_response("Chat is currently disabled", 403, request)
    question = question.strip()
    if not 3 <= len(question) <= MAX_QUESTION_CHARS:
        return error_response("Question must have between 3 and 2,000 characters", 400, request)
    try:
        if not await run_in_threadpool(_reserve_quota, identity):
            return error_response("Too many questions. Try again in a minute.", 429, request)
    except (RuntimeError, PyMongoError):
        return error_response("Chat is temporarily unavailable", 503, request)
    if _slots.locked():
        return error_response("Chat is busy. Please try again shortly.", 503, request)

    started_at = time.perf_counter()
    async with _slots:
        attachment = None
        if file:
            try:
                suffix, content = await read_document(file)
                attachment = await run_in_threadpool(extract_document_text, suffix, content)
                if len(attachment) > MAX_ATTACHMENT_CONTEXT:
                    raise ValueError("Attachment is too long. Upload the relevant sections only.")
            except ValueError as error:
                return error_response(str(error), 400, request)
            except Exception:
                return error_response("Attachment could not be read", 400, request)
        try:
            answer, sources, retrieval_score = await run_in_threadpool(_answer_question, question, attachment)
            safe_sources = [{"id": item["id"], "source": item["source"]} for item in sources]
            query_id = await run_in_threadpool(
                store_legal_query, identity.user_id, question, answer, confidence=retrieval_score, sources=safe_sources
            )
        except Exception as error:
            logger.warning("Chat query failed ({})", type(error).__name__)
            return error_response("Unable to process this question right now", 502, request)

    return success_payload({
        "answer": answer,
        "sources": sources,
        "retrievalSimilarity": retrieval_score,
        "queryId": query_id,
        "processingMs": round((time.perf_counter() - started_at) * 1000, 2),
    }, message="Query processed successfully", request=request)


@router.post("/feedback/")
def submit_feedback(request: Request, identity: User, query_id: str = Form(...), feedback: str = Form(...)):
    if feedback not in {"helpful", "not_helpful", "partially_helpful"}:
        return error_response("Invalid feedback value", 400, request)
    if not update_query_feedback(query_id, feedback, identity.user_id):
        return error_response("Query not found", 404, request)
    return success_payload({"queryId": query_id}, message="Feedback recorded", request=request)


@router.get("/history/{user_id}")
def get_query_history(request: Request, identity: User, user_id: str, limit: int = Query(10, ge=1, le=100)):
    if user_id != identity.user_id:
        return error_response("History not found", 404, request)
    history = get_user_query_history(identity.user_id, limit)
    return success_payload({"userId": identity.user_id, "totalQueries": len(history), "queries": history}, request=request)


@router.get("/analytics/")
def get_analytics(request: Request, identity: Admin, days: int = Query(7, ge=1, le=90)):
    return success_payload(get_analytics_summary(days), request=request)


@router.get("/health/")
def health_check(request: Request):
    if not check_mongodb_health():
        return error_response("Chat database is unavailable", 503, request)
    return success_payload({"status": "healthy"}, request=request)
