from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from app.schemas import (
    AISuggestRequest,
    AISuggestResponse,
    AIAnalyzeRequest,
    AIAnalyzeResponse
)
from app.services.ai_service import ai_service
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/suggest", response_model=AISuggestResponse)
async def suggest_text(request: AISuggestRequest):
    """
    Generate AI suggestion for the given text
    
    Requirement: "POST /api/ai/suggest"
    
    Performs:
    - Context retrieval from vector store
    - Template selection based on action
    - AI suggestion generation
    - Result caching
    - Token counting
    
    Args:
        request: Suggestion request with text, action, optional context/tone
    
    Returns:
        AI suggestion with metadata
    
    Raises:
        400: Invalid action
        500: AI service error
    """
    try:
        # Validate action
        valid_actions = [
            "improve_writing",
            "make_shorter",
            "make_longer",
            "change_tone",
            "fix_grammar"
        ]
        
        if request.action not in valid_actions:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid action. Must be one of: {', '.join(valid_actions)}"
            )
        
        # Validate tone if action is change_tone
        if request.action == "change_tone":
            if not request.tone:
                raise HTTPException(
                    status_code=400,
                    detail="Tone is required for change_tone action"
                )
            
            valid_tones = ["professional", "casual", "friendly"]
            if request.tone not in valid_tones:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid tone. Must be one of: {', '.join(valid_tones)}"
                )
        
        # Generate suggestion
        result = await ai_service.suggest(
            text=request.text,
            action=request.action,
            context=request.context,
            tone=request.tone,
        )
        
        return AISuggestResponse(**result)
        
    except HTTPException:
        raise
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error in suggest endpoint: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to generate suggestion. Please try again."
        )


@router.post("/stream")
async def stream_suggestion(request: AISuggestRequest):
    """
    Stream AI suggestion token by token
    
    Requirement: "POST /api/ai/stream"
    Requirement: "Implement streaming responses for real-time suggestions"
    
    Uses Server-Sent Events (SSE) to stream tokens as they're generated
    
    Args:
        request: Suggestion request with text, action, optional context/tone
    
    Returns:
        Streaming response with tokens
    
    Note:
        Frontend should use EventSource or similar to receive stream
    """
    
    async def generate():
        try:
            async for token in ai_service.stream_suggestion(
                text=request.text,
                action=request.action,
                context=request.context,
                tone=request.tone,
            ):
                # Send token in SSE format
                yield f"{token}"
        except Exception as e:
            logger.error(f"Error in streaming: {e}", exc_info=True)
            yield f"\n\nError: Failed to generate suggestion"
    
    return StreamingResponse(
        generate(),
        media_type="text/plain",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # Disable buffering in nginx
        }
    )


@router.post("/analyze", response_model=AIAnalyzeResponse)
async def analyze_document(request: AIAnalyzeRequest):
    """
    Analyze document and provide insights
    
    Requirement: "POST /api/ai/analyze"
    Requirement: "analyze_document: Return insights (readability score, key points, suggested improvements)"
    
    Provides:
    - Readability score (0-100)
    - Sentiment analysis
    - Key topics extraction
    - Improvement suggestions
    - Word count and reading time
    
    Args:
        request: Analysis request with document content
    
    Returns:
        Comprehensive document analysis
    
    Raises:
        400: Empty content
        500: AI service error
    """
    try:
        # Validate content
        if not request.content or not request.content.strip():
            raise HTTPException(
                status_code=400,
                detail="Content cannot be empty"
            )
        
        # Analyze document
        result = await ai_service.analyze_document(request.content)
        
        return AIAnalyzeResponse(**result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in analyze endpoint: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to analyze document. Please try again."
        )
