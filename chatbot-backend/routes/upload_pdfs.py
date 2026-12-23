
from typing import Annotated

from fastapi import APIRouter, Depends, File, Request, UploadFile
from starlette.concurrency import run_in_threadpool

from middlewares.auth import Identity, require_publisher
from modules.async_processor import get_processing_status, queue_document
from modules.document_text import read_document
from utils.response_envelope import error_response, success_payload

router = APIRouter()
Publisher = Annotated[Identity, Depends(require_publisher)]


@router.post("/upload/")
@router.post("/upload_pdfs/", include_in_schema=False)
async def upload_documents(request: Request, identity: Publisher, files: list[UploadFile] = File(...)):
    if not 1 <= len(files) <= 5:
        return error_response("Upload between 1 and 5 files at once", 400, request)

    queued, rejected = [], []
    for upload in files:
        try:
            suffix, content = await read_document(upload)
            file_id = await run_in_threadpool(queue_document, identity.user_id, suffix, content)
        except ValueError as error:
            rejected.append({"filename": upload.filename, "reason": str(error)})
            continue
        except RuntimeError:
            return error_response("Upload storage is temporarily unavailable", 503, request)
        queued.append({"file_id": file_id, "filename": upload.filename, "size": len(content)})

    payload = {"files": queued, "count": len(queued), "rejectedFiles": rejected, "status": "queued"}
    if not queued:
        return error_response("All files were rejected", 400, request, data=payload)
    return success_payload(payload, message="Upload queued", request=request)


@router.get("/upload/status/{file_id}")
def upload_status(request: Request, file_id: str, identity: Publisher):
    status = get_processing_status(file_id, identity.user_id)
    if status is None:
        return error_response("Upload not found", 404, request)
    return success_payload({"file_id": file_id, **status}, request=request)
