from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from typing import Dict, List
from datetime import datetime, timedelta
import logging
import os
from app.config import settings

logger = logging.getLogger(__name__)


class RateLimiterMiddleware(BaseHTTPMiddleware):
    """
    Rate limiting middleware
    
    Requirement: "Implement rate limiting (max 10 requests per minute per user)"
    Limits requests per IP address and endpoint using sliding window algorithm
    """
    
    def __init__(self, app):
        super().__init__(app)
        # Track requests per IP and endpoint combination
        self.requests: Dict[str, List[datetime]] = {}
        self.limit = settings.RATE_LIMIT_PER_MINUTE
        self.window = 60  # seconds
        self.cleanup_counter = 0
    
    async def dispatch(self, request: Request, call_next):
        """
        Process request with rate limiting
        
        Uses sliding window to track requests per IP
        Returns 429 Too Many Requests if limit exceeded
        """
        # Skip rate limiting if disabled via environment variable
        if os.environ.get("DISABLE_RATE_LIMITING", "").lower() in ("true", "1", "yes"):
            return await call_next(request)
        
        # Get client IP and endpoint
        client_ip = self._get_client_ip(request)
        endpoint = self._get_endpoint_key(request)
        
        # Create unique key for IP + endpoint combination
        rate_limit_key = f"{client_ip}:{endpoint}"
        
        # Check if rate limited
        now = datetime.now()
        
        if self._is_rate_limited(rate_limit_key, now):
            # Get retry-after time
            if rate_limit_key in self.requests:
                oldest_request = self.requests[rate_limit_key][0]
                retry_after = int((oldest_request + timedelta(seconds=self.window) - now).total_seconds())
                retry_after = max(1, retry_after)
            else:
                retry_after = self.window
            
            logger.warning(f"Rate limit exceeded for IP: {client_ip} on endpoint: {endpoint}")
            
            return JSONResponse(
                status_code=429,
                content={
                    "detail": f"Rate limit exceeded for {endpoint}. Maximum {self.limit} requests per minute per endpoint. Try again in {retry_after} seconds.",
                    "error": "rate_limit_exceeded",
                    "endpoint": endpoint,
                    "retry_after": retry_after
                },
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(self.limit),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(int((now + timedelta(seconds=self.window)).timestamp()))
                }
            )
        
        # Record this request
        if rate_limit_key not in self.requests:
            self.requests[rate_limit_key] = []
        self.requests[rate_limit_key].append(now)
        
        # Process request
        response = await call_next(request)
        
        # Add rate limit headers
        requests_in_window = len(self.requests.get(rate_limit_key, []))
        response.headers["X-RateLimit-Limit"] = str(self.limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, self.limit - requests_in_window))
        response.headers["X-RateLimit-Reset"] = str(int((now + timedelta(seconds=self.window)).timestamp()))
        
        # Periodic cleanup
        self.cleanup_counter += 1
        if self.cleanup_counter % 100 == 0:
            self._cleanup_old_entries()
        
        return response
    
    def _get_client_ip(self, request: Request) -> str:
        """
        Extract client IP from request
        
        Handles X-Forwarded-For header for proxies
        """
        # Check X-Forwarded-For header (set by proxies)
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            # Take the first IP in the list
            return forwarded_for.split(",")[0].strip()
        
        # Check X-Real-IP header (set by some proxies)
        real_ip = request.headers.get("X-Real-IP")
        if real_ip:
            return real_ip.strip()
        
        # Fall back to direct client
        if request.client:
            return request.client.host
        
        return "unknown"
    
    def _get_endpoint_key(self, request: Request) -> str:
        """
        Extract endpoint key from request
        
        Returns a normalized endpoint key for rate limiting
        """
        # Get the path and method
        path = request.url.path
        method = request.method
        
        # Normalize path to group similar endpoints
        # Remove query parameters and path parameters for grouping
        if path.startswith('/api/documents/'):
            # Group all document operations by ID
            if path.endswith('/') and len(path.split('/')) > 3:
                # Document by ID operations
                return f"{method}:/api/documents/{{id}}"
            else:
                # Document list operations
                return f"{method}:/api/documents"
        elif path.startswith('/api/ai/'):
            # Group AI endpoints by action
            if '/suggest' in path:
                return f"{method}:/api/ai/suggest"
            elif '/stream' in path:
                return f"{method}:/api/ai/stream"
            elif '/analyze' in path:
                return f"{method}:/api/ai/analyze"
            else:
                return f"{method}:/api/ai"
        else:
            # Use the full path for other endpoints
            return f"{method}:{path}"
    
    def _is_rate_limited(self, rate_limit_key: str, now: datetime) -> bool:
        """
        Check if client is rate limited using sliding window
        
        Args:
            rate_limit_key: IP + endpoint combination key
            now: Current time
        
        Returns:
            True if rate limited
        """
        if rate_limit_key not in self.requests:
            return False
        
        # Remove requests outside the time window
        cutoff = now - timedelta(seconds=self.window)
        self.requests[rate_limit_key] = [
            req_time for req_time in self.requests[rate_limit_key]
            if req_time > cutoff
        ]
        
        # Check if limit exceeded
        return len(self.requests[rate_limit_key]) >= self.limit
    
    def _cleanup_old_entries(self):
        """
        Remove old entries from request tracking to prevent memory leak
        """
        now = datetime.now()
        cutoff = now - timedelta(seconds=self.window * 2)  # Keep 2x window for safety
        
        keys_to_remove = []
        
        for rate_limit_key, req_times in self.requests.items():
            # Filter out old requests
            self.requests[rate_limit_key] = [
                req_time for req_time in req_times
                if req_time > cutoff
            ]
            
            # Mark for removal if empty
            if not self.requests[rate_limit_key]:
                keys_to_remove.append(rate_limit_key)
        
        # Remove empty entries
        for key in keys_to_remove:
            del self.requests[key]
        
        if keys_to_remove:
            logger.debug(f"Cleaned up {len(keys_to_remove)} rate limiter entries")

