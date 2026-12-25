import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from middlewares.exception_handlers import catch_exception_middleware
from middlewares.body_limit import RequestSizeLimit
from middlewares.metrics import instrument_request_middleware
from middlewares.request_context import attach_request_id_middleware
from routes.contract_review import router as contract_review_router
from jury_v2 import VERSION
from models.schemas import HealthResponse
from logger import logger
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest

@asynccontextmanager
async def lifespan(app: FastAPI):
    from jury_v2.inference import load_models
    load_models()
    logger.info(f"Jury AI {VERSION} local models ready")
    yield


app = FastAPI(
    lifespan=lifespan,
    title="JURY AI Contract Review API",
    description="Isolated contract review backend for document analysis",
    version=VERSION,
)

# Keep CORS aligned with other local services
cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.middleware("http")(instrument_request_middleware)
app.middleware("http")(catch_exception_middleware)
app.middleware("http")(attach_request_id_middleware)

@app.get("/")
async def root():
    return {"status": "ok", "message": "JURY AI Contract Review Backend is running"}

@app.get("/health", response_model=HealthResponse)
async def health_check(request: Request):
    request_id = getattr(request.state, "request_id", None)
    return HealthResponse(
        success=True,
        message="Health check successful",
        requestId=request_id,
        data={"status": "healthy", "engine": VERSION},
        status="healthy",
        service="contract-review-backend",
        version=VERSION,
    )


@app.get("/metrics")
async def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


app.include_router(contract_review_router)
app.add_middleware(RequestSizeLimit, max_bytes=11 * 1024 * 1024)
