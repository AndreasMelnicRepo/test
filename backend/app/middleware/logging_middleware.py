from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
import logging
import time
import uuid

logger = logging.getLogger(__name__)


class LoggingMiddleware(BaseHTTPMiddleware):
    """
    Structured logging middleware
    
    Requirement: "Implement logging and monitoring for AI requests"
    Logs all requests and responses with timing and metadata
    """
    
    async def dispatch(self, request: Request, call_next):
        """
        Log request and response with timing
        
        Adds request ID for tracing
        """
        # Generate request ID for tracing
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        
        # Log incoming request
        self._log_request(request, request_id)
        
        # Process request and measure time
        start_time = time.time()
        
        try:
            response = await call_next(request)
            duration = time.time() - start_time
            
            # Log successful response
            self._log_response(request, response, duration, request_id)
            
            # Add request ID to response headers
            response.headers["X-Request-ID"] = request_id
            
            return response
            
        except Exception as e:
            duration = time.time() - start_time
            
            # Log error
            logger.error(
                f"Request failed | "
                f"request_id={request_id} | "
                f"method={request.method} | "
                f"path={request.url.path} | "
                f"duration={duration:.3f}s | "
                f"error={str(e)}",
                exc_info=True
            )
            
            raise
    
    def _log_request(self, request: Request, request_id: str):
        """
        Log incoming request
        
        Args:
            request: FastAPI request
            request_id: Unique request ID
        """
        # Extract relevant info
        method = request.method
        path = request.url.path
        query_params = dict(request.query_params)
        client_ip = request.client.host if request.client else "unknown"
        user_agent = request.headers.get("user-agent", "unknown")
        
        logger.info(
            f"Request started | "
            f"request_id={request_id} | "
            f"method={method} | "
            f"path={path} | "
            f"client_ip={client_ip} | "
            f"user_agent={user_agent} | "
            f"query_params={query_params}"
        )
    
    def _log_response(
        self,
        request: Request,
        response,
        duration: float,
        request_id: str
    ):
        """
        Log response details
        
        Args:
            request: FastAPI request
            response: Response object
            duration: Request duration in seconds
            request_id: Unique request ID
        """
        method = request.method
        path = request.url.path
        status_code = response.status_code
        
        # Determine log level based on status code
        if status_code >= 500:
            log_level = logging.ERROR
        elif status_code >= 400:
            log_level = logging.WARNING
        else:
            log_level = logging.INFO
        
        logger.log(
            log_level,
            f"Request completed | "
            f"request_id={request_id} | "
            f"method={method} | "
            f"path={path} | "
            f"status={status_code} | "
            f"duration={duration:.3f}s"
        )

