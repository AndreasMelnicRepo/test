from typing import Optional, Any, Dict
import json
import hashlib
import logging
from datetime import datetime, timedelta
from app.config import settings

logger = logging.getLogger(__name__)


class CacheService:
    """
    Service for caching AI responses
    
    Requirement: "Add caching for identical requests"
    Uses Redis if available, falls back to in-memory cache
    """
    
    def __init__(self):
        self.redis_client = None
        self.memory_cache: Dict[str, tuple[Any, datetime]] = {}
        self._init_redis()
    
    def _init_redis(self):
        """
        Initialize Redis connection
        Falls back to in-memory cache if Redis unavailable
        """
        if not settings.REDIS_URL:
            logger.info("No REDIS_URL provided, using in-memory cache")
            return
        
        try:
            import redis
            self.redis_client = redis.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                socket_connect_timeout=2
            )
            # Test connection
            self.redis_client.ping()
            logger.info("Redis connected successfully")
        except Exception as e:
            logger.warning(f"Redis connection failed: {e}. Using in-memory cache")
            self.redis_client = None
    
    def _generate_cache_key(self, prefix: str, data: dict) -> str:
        """
        Generate deterministic cache key from data
        
        Args:
            prefix: Key prefix for namespacing
            data: Data to hash
        
        Returns:
            Cache key string
        """
        # Sort keys for deterministic hashing
        sorted_data = json.dumps(data, sort_keys=True)
        hash_object = hashlib.md5(sorted_data.encode())
        return f"{prefix}:{hash_object.hexdigest()}"
    
    async def get(self, key: str) -> Optional[Any]:
        """
        Get value from cache
        
        Tries Redis first, falls back to in-memory cache
        
        Args:
            key: Cache key
        
        Returns:
            Cached value or None if not found
        """
        # Try Redis first
        if self.redis_client:
            try:
                value = self.redis_client.get(key)
                if value:
                    logger.debug(f"Cache hit (Redis): {key}")
                    return json.loads(value)
            except Exception as e:
                logger.error(f"Redis get error: {e}")
        
        # Fall back to memory cache
        if key in self.memory_cache:
            value, expiry = self.memory_cache[key]
            if datetime.now() < expiry:
                logger.debug(f"Cache hit (memory): {key}")
                return value
            else:
                # Expired, remove it
                del self.memory_cache[key]
        
        logger.debug(f"Cache miss: {key}")
        return None
    
    async def set(
        self, 
        key: str, 
        value: Any, 
        ttl: Optional[int] = None
    ) -> bool:
        """
        Set value in cache with TTL
        
        Args:
            key: Cache key
            value: Value to cache (must be JSON serializable)
            ttl: Time to live in seconds (default from settings)
        
        Returns:
            True if successful
        """
        ttl = ttl or settings.CACHE_TTL
        
        # Try Redis first
        if self.redis_client:
            try:
                serialized = json.dumps(value)
                self.redis_client.setex(key, ttl, serialized)
                logger.debug(f"Cache set (Redis): {key}, TTL: {ttl}s")
                return True
            except Exception as e:
                logger.error(f"Redis set error: {e}")
        
        # Fall back to memory cache
        expiry = datetime.now() + timedelta(seconds=ttl)
        self.memory_cache[key] = (value, expiry)
        logger.debug(f"Cache set (memory): {key}, TTL: {ttl}s")
        
        # Cleanup expired entries periodically
        if len(self.memory_cache) % 100 == 0:
            self._cleanup_memory_cache()
        
        return True
    
    async def delete(self, key: str) -> bool:
        """
        Delete value from cache
        
        Args:
            key: Cache key
        
        Returns:
            True if deleted
        """
        deleted = False
        
        # Delete from Redis
        if self.redis_client:
            try:
                deleted = bool(self.redis_client.delete(key))
            except Exception as e:
                logger.error(f"Redis delete error: {e}")
        
        # Delete from memory cache
        if key in self.memory_cache:
            del self.memory_cache[key]
            deleted = True
        
        return deleted
    
    async def clear_pattern(self, pattern: str) -> int:
        """
        Clear all keys matching pattern
        
        Args:
            pattern: Pattern to match (e.g., "ai_suggest:*")
        
        Returns:
            Number of keys cleared
        """
        count = 0
        
        # Clear from Redis
        if self.redis_client:
            try:
                cursor = 0
                while True:
                    cursor, keys = self.redis_client.scan(
                        cursor, 
                        match=pattern, 
                        count=100
                    )
                    if keys:
                        count += self.redis_client.delete(*keys)
                    if cursor == 0:
                        break
            except Exception as e:
                logger.error(f"Redis clear pattern error: {e}")
        
        # Clear from memory cache
        keys_to_delete = [
            k for k in self.memory_cache.keys() 
            if pattern.replace("*", "") in k
        ]
        for key in keys_to_delete:
            del self.memory_cache[key]
            count += 1
        
        logger.info(f"Cleared {count} keys matching pattern: {pattern}")
        return count
    
    def _cleanup_memory_cache(self):
        """Remove expired entries from memory cache"""
        now = datetime.now()
        expired_keys = [
            k for k, (_, expiry) in self.memory_cache.items()
            if now >= expiry
        ]
        for key in expired_keys:
            del self.memory_cache[key]
        
        if expired_keys:
            logger.debug(f"Cleaned up {len(expired_keys)} expired cache entries")


# Singleton instance
cache_service = CacheService()

