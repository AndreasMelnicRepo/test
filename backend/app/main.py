from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.config import settings
from app.database import init_db
from app.routers import documents, ai
from app.middleware import RateLimiterMiddleware, LoggingMiddleware
from app.schemas import HealthCheckResponse

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    logger.info("Starting up application...")
    
    # Initialize database tables
    init_db()
    logger.info("Database initialized")
    
    # Services are initialized on import
    # - AI service (ai_service)
    # - Cache service (cache_service)
    # - Vector store service (vector_store_service)
    
    yield
    
    logger.info("Shutting down application...")
    # Cleanup is handled automatically
    # - Database connections close on exit
    # - Redis connections close on exit
    # - Vector store is persisted to disk


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for AI-powered document editing",
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Add custom middleware (order matters - rate limiter before CORS)
app.add_middleware(RateLimiterMiddleware)
app.add_middleware(LoggingMiddleware)

# Add CORS middleware last
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(documents.router, prefix="/api/documents", tags=["documents"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
    }


@app.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """
    Health check endpoint with dependency status
    
    TODO: Implement:
    - Check database connection
    - Check Redis connection
    - Check OpenAI API
    - Return detailed status
    """
    return {
        "status": "healthy",
        "version": settings.APP_VERSION,
        "dependencies": {
            "database": "unknown",
            "redis": "unknown",
            "openai": "unknown",
        }
    }
