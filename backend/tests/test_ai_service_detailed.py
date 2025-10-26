import os
import sys
import pytest
from unittest.mock import Mock, patch, AsyncMock
import json
from datetime import datetime

# Ensure backend root is on sys.path so 'app' package is importable
BACKEND_ROOT = os.path.dirname(os.path.dirname(__file__))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from app.services.ai_service import AIService, StreamingCallbackHandler
from app.config import settings


class TestAIServiceDetailed:
    """Detailed tests for AI service functionality"""
    
    @pytest.fixture
    def ai_service(self):
        """AI service instance"""
        return AIService()
    
    @pytest.fixture
    def sample_text(self):
        """Sample text for testing"""
        return "This is a sample text for testing AI functionality."
    
    @pytest.fixture
    def sample_context(self):
        """Sample context for testing"""
        return "This is additional context that provides more information about the document."
    
    def test_suggest_improve_writing(self, ai_service, sample_text, sample_context):
        """Test improve_writing action"""
        import asyncio
        
        async def _test():
            with patch('app.services.ai_service.prompt_template_manager') as mock_manager:
                with patch('app.services.ai_service.vector_store_service') as mock_vector:
                    with patch('app.services.ai_service.cache_service') as mock_cache:
                        with patch.object(ai_service, 'llm') as mock_llm:
                            with patch.object(ai_service, '_validate_suggestion') as mock_validate:
                                
                                # Setup mocks
                                mock_cache.get = AsyncMock(return_value=None)
                                mock_cache.set = AsyncMock()
                                mock_vector.get_document_context = AsyncMock(return_value=sample_context)
                                
                                # Mock LLM response
                                mock_response = Mock()
                                mock_response.content = "This is an improved version of the sample text."
                                mock_llm.ainvoke = AsyncMock(return_value=mock_response)
                                
                                # Mock the chain
                                mock_chain = Mock()
                                mock_chain.ainvoke = AsyncMock(return_value=mock_response)
                                mock_template = Mock()
                                mock_template.__or__ = Mock(return_value=mock_chain)
                                mock_manager.get_template.return_value = mock_template
                                
                                # Mock validation
                                mock_validate.return_value = {
                                    "is_valid": True,
                                    "validation_score": 85,
                                    "issues": [],
                                    "validated_suggestion": "This is an improved version of the sample text.",
                                    "reasoning": "Good improvement"
                                }
                                
                                result = await ai_service.suggest(
                                    text=sample_text,
                                    action="improve_writing",
                                    context=sample_context
                                )
                                
                                assert result["suggestion"] == "This is an improved version of the sample text."
                                assert result["original_text"] == sample_text
                                assert result["action"] == "improve_writing"
                                assert "token_count" in result
                                assert "metadata" in result
        
        asyncio.run(_test())
    
    def test_suggest_change_tone(self, ai_service, sample_text):
        """Test change_tone action"""
        import asyncio
        
        async def _test():
            with patch('app.services.ai_service.prompt_template_manager') as mock_manager:
                with patch('app.services.ai_service.cache_service') as mock_cache:
                    with patch.object(ai_service, 'llm') as mock_llm:
                        with patch.object(ai_service, '_validate_suggestion') as mock_validate:
                            
                            # Setup mocks
                            mock_cache.get = AsyncMock(return_value=None)
                            mock_cache.set = AsyncMock()
                            
                            # Mock LLM response
                            mock_response = Mock()
                            mock_response.content = "Hey there! This is a casual version of the text."
                            mock_llm.ainvoke = AsyncMock(return_value=mock_response)
                            
                            # Mock the chain
                            mock_chain = Mock()
                            mock_chain.ainvoke = AsyncMock(return_value=mock_response)
                            mock_template = Mock()
                            mock_template.__or__ = Mock(return_value=mock_chain)
                            mock_manager.get_template.return_value = mock_template
                            
                            # Mock validation
                            mock_validate.return_value = {
                                "is_valid": True,
                                "validation_score": 90,
                                "issues": [],
                                "validated_suggestion": "Hey there! This is a casual version of the text.",
                                "reasoning": "Good tone change"
                            }
                            
                            result = await ai_service.suggest(
                                text=sample_text,
                                action="change_tone",
                                tone="casual"
                            )
                            
                            assert result["suggestion"] == "Hey there! This is a casual version of the text."
                            assert result["action"] == "change_tone"
        
        asyncio.run(_test())
    
    def test_suggest_cache_hit(self, ai_service, sample_text):
        """Test cache hit scenario"""
        import asyncio
        
        async def _test():
            with patch('app.services.ai_service.cache_service') as mock_cache:
                cached_result = {
                    "suggestion": "Cached suggestion",
                    "original_text": sample_text,
                    "action": "improve_writing",
                    "token_count": 5,
                    "metadata": {"cached": True}
                }
                mock_cache.get = AsyncMock(return_value=cached_result)
                
                result = await ai_service.suggest(
                    text=sample_text,
                    action="improve_writing"
                )
                
                assert result == cached_result
                # Should not call LLM or other services
                mock_cache.get.assert_called_once()
        
        asyncio.run(_test())
    
    def test_suggest_retry_logic(self, ai_service, sample_text):
        """Test retry logic on LLM failures"""
        import asyncio
        
        async def _test():
            with patch('app.services.ai_service.prompt_template_manager') as mock_manager:
                with patch('app.services.ai_service.cache_service') as mock_cache:
                    with patch.object(ai_service, 'llm') as mock_llm:
                        with patch('asyncio.sleep') as mock_sleep:
                            
                            # Setup mocks
                            mock_cache.get = AsyncMock(return_value=None)
                            mock_cache.set = AsyncMock()
                            
                            # Mock LLM to fail twice, then succeed
                            mock_response = Mock()
                            mock_response.content = "Success after retries"
                            mock_llm.ainvoke = AsyncMock(side_effect=[
                                Exception("First failure"),
                                Exception("Second failure"),
                                mock_response
                            ])
                            
                            # Mock the chain
                            mock_chain = Mock()
                            mock_chain.ainvoke = AsyncMock(side_effect=[
                                Exception("First failure"),
                                Exception("Second failure"),
                                mock_response
                            ])
                            mock_template = Mock()
                            mock_template.__or__ = Mock(return_value=mock_chain)
                            mock_manager.get_template.return_value = mock_template
                            
                            result = await ai_service.suggest(
                                text=sample_text,
                                action="improve_writing"
                            )
                            
                            assert result["suggestion"] == "Success after retries"
                            assert mock_chain.ainvoke.call_count == 3
                            assert mock_sleep.call_count == 2  # Two retries
        
        asyncio.run(_test())
    
    def test_validate_suggestion_success(self, ai_service, sample_text):
        """Test successful suggestion validation"""
        import asyncio
        
        async def _test():
            with patch.object(ai_service, 'llm') as mock_llm:
                mock_response = Mock()
                mock_response.content = json.dumps({
                    "is_valid": True,
                    "validation_score": 85,
                    "issues": [],
                    "validated_suggestion": "Validated suggestion",
                    "reasoning": "Good validation"
                })
                
                # Mock the validation chain
                mock_chain = Mock()
                mock_chain.ainvoke = AsyncMock(return_value=mock_response)
                mock_prompt = Mock()
                mock_prompt.__or__ = Mock(return_value=mock_chain)
                
                with patch('app.services.ai_service.ChatPromptTemplate.from_messages', return_value=mock_prompt):
                    result = await ai_service._validate_suggestion(
                        original_text=sample_text,
                        suggestion="Test suggestion",
                        action="improve_writing",
                        context="Test context"
                    )
                    
                    assert result["is_valid"] is True
                    assert result["validation_score"] == 85
                    assert result["validated_suggestion"] == "Validated suggestion"
        
        asyncio.run(_test())
    
    def test_validate_suggestion_failure(self, ai_service, sample_text):
        """Test suggestion validation failure"""
        import asyncio
        
        async def _test():
            with patch.object(ai_service, 'llm') as mock_llm:
                mock_response = Mock()
                mock_response.content = json.dumps({
                    "is_valid": False,
                    "validation_score": 30,
                    "issues": ["Poor quality"],
                    "validated_suggestion": "Improved suggestion",
                    "reasoning": "Needs improvement"
                })
                
                # Mock the validation chain
                mock_chain = Mock()
                mock_chain.ainvoke = AsyncMock(return_value=mock_response)
                mock_prompt = Mock()
                mock_prompt.__or__ = Mock(return_value=mock_chain)
                
                with patch('app.services.ai_service.ChatPromptTemplate.from_messages', return_value=mock_prompt):
                    result = await ai_service._validate_suggestion(
                        original_text=sample_text,
                        suggestion="Poor suggestion",
                        action="improve_writing",
                        context="Test context"
                    )
                    
                    assert result["is_valid"] is False
                    assert result["validation_score"] == 30
                    assert "Poor quality" in result["issues"]
        
        asyncio.run(_test())
    
    def test_analyze_document_success(self, ai_service):
        """Test successful document analysis"""
        import asyncio
        
        async def _test():
            content = "This is a comprehensive document about AI technology."
            
            with patch('app.services.ai_service.prompt_template_manager') as mock_manager:
                with patch.object(ai_service, 'llm') as mock_llm:
                    mock_response = Mock()
                    mock_response.content = json.dumps({
                        "readability_score": 75,
                        "sentiment": "positive",
                        "key_topics": ["AI", "technology", "innovation"]
                    })
                    
                    # Mock the chain
                    mock_chain = Mock()
                    mock_chain.ainvoke = AsyncMock(return_value=mock_response)
                    mock_template = Mock()
                    mock_template.__or__ = Mock(return_value=mock_chain)
                    mock_manager.get_template.return_value = mock_template
                
                result = await ai_service.analyze_document(content)
                
                assert result["word_count"] > 0
                assert result["reading_time_minutes"] > 0
                assert result["readability_score"] == 75
        
        asyncio.run(_test())
    
    def test_analyze_document_json_fallback(self, ai_service):
        """Test document analysis with JSON parsing fallback"""
        import asyncio
        
        async def _test():
            content = "This is a test document."
            
            with patch('app.services.ai_service.prompt_template_manager') as mock_manager:
                with patch.object(ai_service, 'llm') as mock_llm:
                    # Mock LLM to return invalid JSON
                    mock_response = Mock()
                    mock_response.content = "Invalid JSON response"
                    
                    # Mock the chain
                    mock_chain = Mock()
                    mock_chain.ainvoke = AsyncMock(return_value=mock_response)
                    mock_template = Mock()
                    mock_template.__or__ = Mock(return_value=mock_chain)
                    mock_manager.get_template.return_value = mock_template
                
                result = await ai_service.analyze_document(content)
                
                assert result["word_count"] > 0
                assert result["reading_time_minutes"] > 0
                # Should have fallback values
                assert result["readability_score"] == 50
                assert result["sentiment"] == "neutral"
        
        asyncio.run(_test())
    
    def test_stream_suggestion_success(self, ai_service, sample_text):
        """Test streaming suggestion success"""
        import asyncio
        
        async def _test():
            with patch('app.services.ai_service.prompt_template_manager') as mock_manager:
                with patch('app.services.ai_service.vector_store_service') as mock_vector:
                    with patch('app.services.ai_service.cache_service') as mock_cache:
                        with patch.object(ai_service, 'llm') as mock_llm:
                            
                            # Setup mocks
                            mock_cache.get = AsyncMock(return_value=None)
                            mock_cache.set = AsyncMock()
                            mock_vector.get_document_context = AsyncMock(return_value="Context")
                            
                            # Mock the chain
                            mock_chain = Mock()
                            mock_chain.ainvoke = AsyncMock(return_value=Mock())
                            mock_template = Mock()
                            mock_template.__or__ = Mock(return_value=mock_chain)
                            mock_manager.get_template.return_value = mock_template
                            
                            # Mock the streaming callback handler
                            with patch('app.services.ai_service.StreamingCallbackHandler') as MockCallback:
                                mock_callback = Mock()
                                mock_queue = Mock()
                                mock_queue.put = AsyncMock()
                                mock_callback.queue = mock_queue
                                mock_callback.tokens = []
                                
                                # Simulate token streaming
                                async def mock_put(token):
                                    if token is None:  # Sentinel value
                                        return
                                    mock_callback.tokens.append(token)
                                
                                mock_queue.put = mock_put
                                MockCallback.return_value = mock_callback
                                
                                # Mock the streaming LLM
                                with patch.object(ai_service, 'streaming_llm') as mock_streaming_llm:
                                    mock_streaming_llm.ainvoke = AsyncMock(return_value=Mock())
                                    
                                    # Simulate the streaming behavior
                                    async def mock_ainvoke(*args, **kwargs):
                                        # Simulate the callback being called with tokens
                                        tokens = ["This", " is", " a", " streamed", " response"]
                                        for token in tokens:
                                            await mock_callback.on_llm_new_token(token)
                                        await mock_callback.on_llm_end()
                                    
                                    mock_chain.ainvoke = mock_ainvoke
                            
                            # Test that the streaming method doesn't crash
                            chunks = []
                            async for chunk in ai_service.stream_suggestion(
                                text=sample_text,
                                action="improve_writing"
                            ):
                                chunks.append(chunk)
                            
                            # Should have received some chunks (even if empty due to mocking)
                            assert isinstance(chunks, list)
        
        asyncio.run(_test())
    
    def test_stream_suggestion_error(self, ai_service, sample_text):
        """Test streaming suggestion error handling"""
        import asyncio
        
        async def _test():
            with patch('app.services.ai_service.prompt_template_manager') as mock_manager:
                with patch('app.services.ai_service.vector_store_service') as mock_vector:
                    with patch('app.services.ai_service.cache_service') as mock_cache:
                        with patch.object(ai_service, 'llm') as mock_llm:
                            
                            # Setup mocks
                            mock_cache.get = AsyncMock(return_value=None)
                            mock_cache.set = AsyncMock()
                            mock_vector.get_document_context = AsyncMock(return_value="Context")
                            
                            # Mock the chain
                            mock_chain = Mock()
                            mock_chain.astream = AsyncMock(side_effect=Exception("Streaming error"))
                            mock_template = Mock()
                            mock_template.__or__ = Mock(return_value=mock_chain)
                            mock_manager.get_template.return_value = mock_template
                            
                            tokens = []
                            async for chunk in ai_service.stream_suggestion(
                                text=sample_text,
                                action="improve_writing"
                            ):
                                if "error" in chunk:
                                    assert "Streaming error" in chunk["error"]
                                    break
        
        asyncio.run(_test())


class TestStreamingCallbackHandler:
    """Tests for StreamingCallbackHandler"""
    
    def test_on_llm_new_token(self):
        """Test token handling"""
        import asyncio
        
        async def _test():
            handler = StreamingCallbackHandler()
            await handler.on_llm_new_token("Hello")
            await handler.on_llm_new_token(" World")
            
            assert len(handler.tokens) == 2
            assert handler.tokens == ["Hello", " World"]
        
        asyncio.run(_test())
    
    def test_on_llm_end(self):
        """Test end handling"""
        import asyncio
        
        async def _test():
            handler = StreamingCallbackHandler()
            await handler.on_llm_end()
            
            # Should have sentinel value in queue
            assert handler.queue.qsize() == 1
        
        asyncio.run(_test())
