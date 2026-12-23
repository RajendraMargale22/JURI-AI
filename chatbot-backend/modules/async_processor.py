
"""Durable MongoDB queue for public knowledge-base indexing."""

import asyncio
from datetime import datetime, timedelta, timezone
from functools import lru_cache
import os
from uuid import uuid4

from bson.binary import Binary
from pymongo import ASCENDING, ReturnDocument
from pymongo.errors import DuplicateKeyError

from config.mongodb import get_db
from logger import logger
from modules.document_text import extract_document_text

KNOWLEDGE_NAMESPACE = os.getenv("KNOWLEDGE_NAMESPACE", "public-kb-v2")
MAX_ATTEMPTS = 3
LEASE = timedelta(minutes=10)
MAX_PENDING_PER_USER = 20


def _jobs():
    db = get_db()
    if db is None:
        raise RuntimeError("Document storage is unavailable")
    return db["knowledge_ingestion_jobs"]


def queue_document(user_id: str, suffix: str, content: bytes) -> str:
    from hashlib import sha256

    jobs = _jobs()
    file_id = sha256(user_id.encode() + suffix.encode() + content).hexdigest()
    if jobs.find_one({"_id": file_id, "status": {"$ne": "failed"}}, {"_id": 1}):
        return file_id
    outstanding = jobs.count_documents({"userId": user_id, "status": {"$in": ["queued", "processing"]}},
                                       limit=MAX_PENDING_PER_USER)
    if outstanding >= MAX_PENDING_PER_USER:
        raise ValueError("Upload queue is full for this account")
    now = datetime.now(timezone.utc)
    try:
        jobs.update_one({"_id": file_id, "status": "failed"}, {
            "$setOnInsert": {"userId": user_id, "createdAt": now},
            "$set": {"suffix": suffix, "content": Binary(content), "status": "queued",
                     "attempts": 0, "retryAt": now},
            "$unset": {"leaseUntil": 1, "leaseId": 1, "finishedAt": 1}
        }, upsert=True)
    except DuplicateKeyError:
        pass
    return file_id


def get_processing_status(file_id: str, user_id: str):
    return _jobs().find_one(
        {"_id": file_id, "userId": user_id}, {"_id": 0, "status": 1, "chunks": 1}
    )


def published_document_ids(document_ids: list[str]) -> set[str]:
    if not document_ids:
        return set()
    return {row["_id"] for row in _jobs().find(
        {"_id": {"$in": document_ids}, "status": "completed"}, {"_id": 1}
    )}


def _index_job(job) -> int:
    from langchain_text_splitters import RecursiveCharacterTextSplitter
    from modules.model_cache import get_cached_embedding_model, get_cached_pinecone_index

    text = extract_document_text(job["suffix"], job["content"])
    chunks = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=100).split_text(text)
    embeddings = get_cached_embedding_model()
    index = get_cached_pinecone_index()
    for offset in range(0, len(chunks), 32):
        batch = chunks[offset:offset + 32]
        vectors = embeddings.embed_documents(batch)
        if len(vectors) != len(batch):
            raise RuntimeError("Embedding count mismatch")
        index.upsert(vectors=[
            (f"{job['_id']}-{number}", vector, {"text": chunk, "document_id": job["_id"], "chunk": number + 1})
            for number, (chunk, vector) in enumerate(zip(batch, vectors), offset)
        ], namespace=KNOWLEDGE_NAMESPACE)
        result = _jobs().update_one(
            {"_id": job["_id"], "leaseId": job["leaseId"]},
            {"$set": {"leaseUntil": datetime.now(timezone.utc) + LEASE}}
        )
        if result.matched_count != 1:
            raise RuntimeError("Knowledge-base job lease expired")
    return len(chunks)


def _process_next_job() -> bool:
    jobs = _jobs()
    now = datetime.now(timezone.utc)
    jobs.update_many({"status": "processing", "leaseUntil": {"$lte": now}, "attempts": {"$gte": MAX_ATTEMPTS}}, {
        "$set": {"status": "failed", "finishedAt": now}, "$unset": {"content": 1, "leaseId": 1, "leaseUntil": 1}
    })
    job = jobs.find_one_and_update({
        "attempts": {"$lt": MAX_ATTEMPTS},
        "$or": [{"status": "queued", "retryAt": {"$lte": now}},
                {"status": "processing", "leaseUntil": {"$lte": now}}]
    }, {"$set": {"status": "processing", "leaseUntil": now + LEASE, "leaseId": uuid4().hex},
        "$inc": {"attempts": 1}}, sort=[("createdAt", ASCENDING)], return_document=ReturnDocument.AFTER)
    if job is None:
        return False

    claim = {"_id": job["_id"], "leaseId": job["leaseId"]}
    try:
        chunks = _index_job(job)
        jobs.update_one(claim, {
            "$set": {"status": "completed", "finishedAt": datetime.now(timezone.utc), "chunks": chunks},
            "$unset": {"content": 1, "leaseId": 1, "leaseUntil": 1}
        })
    except Exception as error:
        logger.warning("Knowledge-base job failed ({})", type(error).__name__)
        failed = job["attempts"] >= MAX_ATTEMPTS or isinstance(error, ValueError)
        update = {"$set": {"status": "failed" if failed else "queued"},
                  "$unset": {"leaseId": 1, "leaseUntil": 1}}
        if failed:
            update["$set"]["finishedAt"] = datetime.now(timezone.utc)
            update["$unset"]["content"] = 1
        else:
            update["$set"]["retryAt"] = datetime.now(timezone.utc) + timedelta(seconds=30 * job["attempts"])
        jobs.update_one(claim, update)
    return True


@lru_cache(maxsize=1)
def prepare_knowledge_storage() -> None:
    db = get_db()
    if db is None:
        raise RuntimeError("Knowledge-base storage is unavailable")
    db.chatbot_quota.create_index("expiresAt", expireAfterSeconds=0)
    db.knowledge_ingestion_jobs.create_index([("status", 1), ("createdAt", 1)])
    db.legal_queries.create_index([("userId", 1), ("identityVerified", 1), ("timestamp", -1)])


async def process_knowledge_queue() -> None:
    while True:
        try:
            await asyncio.to_thread(prepare_knowledge_storage)
            if await asyncio.to_thread(_process_next_job):
                continue
        except Exception as error:
            logger.warning("Knowledge-base worker unavailable ({})", type(error).__name__)
        await asyncio.sleep(5)
