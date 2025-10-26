import tiktoken
from typing import Optional
import logging
import re

logger = logging.getLogger(__name__)

# Cache encoders to avoid repeated loading
_encoder_cache = {}


def get_encoder(model: str = "gpt-4") -> tiktoken.Encoding:
    """Get or create cached encoder for model"""
    if model not in _encoder_cache:
        try:
            _encoder_cache[model] = tiktoken.encoding_for_model(model)
        except KeyError:
            # Fallback to cl100k_base for unknown models
            logger.warning(f"Unknown model {model}, using cl100k_base encoding")
            _encoder_cache[model] = tiktoken.get_encoding("cl100k_base")
    return _encoder_cache[model]


def count_tokens(text: str, model: str = "gpt-4") -> int:
    """
    Count tokens in text using tiktoken
    
    Args:
        text: Text to count tokens for
        model: Model name (for correct encoding)
    
    Returns:
        Number of tokens
    """
    try:
        encoder = get_encoder(model)
        return len(encoder.encode(text))
    except Exception as e:
        logger.error(f"Error counting tokens: {e}")
        # Fallback to rough estimation (1 token ≈ 4 chars)
        return len(text) // 4


# Pricing per 1K tokens (as of Oct 2024)
MODEL_PRICING = {
    "gpt-4": {"prompt": 0.03, "completion": 0.06},
    "gpt-4-turbo": {"prompt": 0.01, "completion": 0.03},
    "gpt-3.5-turbo": {"prompt": 0.0015, "completion": 0.002},
}


def estimate_cost(
    prompt_tokens: int,
    completion_tokens: int,
    model: str = "gpt-4"
) -> float:
    """
    Estimate API cost based on token usage
    
    Args:
        prompt_tokens: Number of prompt tokens
        completion_tokens: Number of completion tokens
        model: Model name
    
    Returns:
        Estimated cost in USD
    """
    pricing = MODEL_PRICING.get(model, MODEL_PRICING["gpt-4"])
    
    prompt_cost = (prompt_tokens / 1000) * pricing["prompt"]
    completion_cost = (completion_tokens / 1000) * pricing["completion"]
    
    return round(prompt_cost + completion_cost, 6)


def truncate_to_token_limit(
    text: str,
    max_tokens: int,
    model: str = "gpt-4"
) -> str:
    """
    Truncate text to fit within token limit
    
    Tries to truncate at sentence boundaries for better results
    
    Args:
        text: Text to truncate
        max_tokens: Maximum number of tokens
        model: Model name
    
    Returns:
        Truncated text
    """
    current_tokens = count_tokens(text, model)
    
    if current_tokens <= max_tokens:
        return text
    
    # Try to truncate at sentence boundaries
    sentences = re.split(r'([.!?]\s+)', text)
    result = ""
    
    for sentence in sentences:
        test_text = result + sentence
        if count_tokens(test_text, model) > max_tokens:
            break
        result = test_text
    
    # If we couldn't add any sentences, do character truncation
    if not result:
        encoder = get_encoder(model)
        tokens = encoder.encode(text)[:max_tokens]
        result = encoder.decode(tokens)
    
    return result.strip()

