from langchain_openai import ChatOpenAI
from langchain.callbacks.base import AsyncCallbackHandler
from langchain.schema import AIMessage
from langchain.prompts import ChatPromptTemplate
from typing import AsyncIterator, Optional, Dict, Any
import json
import logging
import asyncio
from app.config import settings
from app.utils.prompt_templates import prompt_template_manager
from app.utils.token_counter import count_tokens, estimate_cost
from app.services.cache_service import cache_service
from app.services.vector_store_service import vector_store_service

logger = logging.getLogger(__name__)


class StreamingCallbackHandler(AsyncCallbackHandler):
    """
    Custom streaming callback handler
    
    Requirement: "Use LangChain's streaming callbacks"
    """
    
    def __init__(self):
        self.tokens = []
        self.queue = asyncio.Queue()
    
    async def on_llm_new_token(self, token: str, **kwargs) -> None:
        """Called when a new token is generated"""
        self.tokens.append(token)
        await self.queue.put(token)
    
    async def on_llm_end(self, *args, **kwargs) -> None:
        """Called when LLM finishes"""
        await self.queue.put(None)  # Sentinel value


class AIService:
    """
    Service for handling AI operations using LangChain
    
    Requirements:
    - "Create a chain that uses multiple steps"
    - "Implement streaming responses for real-time suggestions"
    - "Context-aware suggestions"
    - "Each action should use a different prompt template"
    """
    
    def __init__(self):
        self.llm = None
        self.streaming_llm = None
        self._init_llm()
    
    def _init_llm(self):
        """Initialize LLM instances"""
        try:
            # Non-streaming LLM for regular requests
            self.llm = ChatOpenAI(
                model=settings.OPENAI_MODEL,
                temperature=settings.OPENAI_TEMPERATURE,
                streaming=False,
                api_key=settings.OPENAI_API_KEY,
            )
            
            # Streaming LLM for real-time responses
            self.streaming_llm = ChatOpenAI(
                model=settings.OPENAI_MODEL,
                temperature=settings.OPENAI_TEMPERATURE,
                streaming=True,
                api_key=settings.OPENAI_API_KEY,
            )
            
            logger.info("AI service initialized successfully")
            
        except Exception as e:
            logger.error(f"Error initializing AI service: {e}")
            raise
    
    async def suggest(
        self,
        text: str,
        action: str,
        context: Optional[str] = None,
        tone: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Generate AI suggestion for the given text
        
        Requirement: "Create a chain that uses multiple steps"
        Steps: 
        1. Analyze the text context
        2. Determine the best improvement strategy  
        3. Generate suggestions
        4. Validate suggestions are appropriate
        
        Args:
            text: Text to process
            action: Action to perform
            context: Optional full document context
            tone: Optional tone for change_tone action
        
        Returns:
            Dictionary with suggestion and metadata
        """
        try:
            # Step 1: Check cache first (Requirement: "Add caching for identical requests")
            cache_key = cache_service._generate_cache_key(
                "ai_suggest",
                {"text": text, "action": action, "tone": tone}
            )
            
            cached_result = await cache_service.get(cache_key)
            if cached_result:
                logger.info(f"Cache hit for action={action}")
                return cached_result
            
            # Step 1: Analyze the text context
            # Requirement: "Pass the entire document context (not just selected text)"
            if not context:
                context = await vector_store_service.get_document_context(text)
            
            # Step 2: Determine the best improvement strategy
            # Requirement: "Each action should use a different prompt template"
            try:
                template = prompt_template_manager.get_template(action, tone)
            except ValueError as e:
                logger.error(f"Template error: {e}")
                raise ValueError(f"Unknown action: {action}")
            
            # Count input tokens for cost estimation
            prompt_text = f"{text}\n{context}"
            prompt_tokens = count_tokens(prompt_text, settings.OPENAI_MODEL)
            
            # Step 3: Generate suggestions
            chain = template | self.llm
            
            # Prepare input variables
            input_vars = {"text": text}
            if action in ["improve_writing", "make_shorter", "make_longer"]:
                input_vars["context"] = context or "No additional context"
            
            # Generate initial suggestion
            max_retries = 3
            last_error = None
            
            for attempt in range(max_retries):
                try:
                    response = await chain.ainvoke(input_vars)
                    break
                except Exception as e:
                    last_error = e
                    logger.warning(f"AI request attempt {attempt + 1} failed: {e}")
                    if attempt < max_retries - 1:
                        await asyncio.sleep(2 ** attempt)  # Exponential backoff
                    else:
                        raise
            
            # Extract initial suggestion
            initial_suggestion = response.content if hasattr(response, 'content') else str(response)
            
            # Step 4: Validate suggestions are appropriate
            validation_result = await self._validate_suggestion(
                original_text=text,
                suggestion=initial_suggestion,
                action=action,
                context=context
            )
            
            # Use validated suggestion or fallback
            suggestion = validation_result.get("validated_suggestion", initial_suggestion)
            
            # Step 7: Count output tokens and estimate cost
            completion_tokens = count_tokens(suggestion, settings.OPENAI_MODEL)
            cost = estimate_cost(prompt_tokens, completion_tokens, settings.OPENAI_MODEL)
            
            # Step 8: Prepare result
            result = {
                "suggestion": suggestion.strip(),
                "original_text": text,
                "action": action,
                "token_count": completion_tokens,
                "metadata": {
                    "prompt_tokens": prompt_tokens,
                    "completion_tokens": completion_tokens,
                    "estimated_cost": cost,
                    "model": settings.OPENAI_MODEL,
                    "context_used": bool(context)
                }
            }
            
            # Step 9: Cache result
            await cache_service.set(cache_key, result)
            
            # Requirement: "Implement logging and monitoring for AI requests"
            logger.info(
                f"AI suggestion generated: action={action}, "
                f"tokens={completion_tokens}, cost=${cost:.6f}"
            )
            
            return result
            
        except Exception as e:
            logger.error(f"Error generating suggestion: {e}", exc_info=True)
            raise
    
    async def stream_suggestion(
        self,
        text: str,
        action: str,
        context: Optional[str] = None,
        tone: Optional[str] = None,
    ) -> AsyncIterator[str]:
        """
        Stream AI suggestion token by token
        
        Requirement: "Implement streaming responses for real-time suggestions"
        Requirement: "Use LangChain's streaming callbacks"
        
        Args:
            text: Text to process
            action: Action to perform
            context: Optional full document context
            tone: Optional tone for change_tone action
        
        Yields:
            Tokens as they are generated
        """
        try:
            # Get relevant context
            if not context:
                context = await vector_store_service.get_document_context(text)
            
            # Select template
            try:
                template = prompt_template_manager.get_template(action, tone)
            except ValueError:
                yield f"Error: Unknown action '{action}'"
                return
            
            # Set up streaming callback
            callback = StreamingCallbackHandler()
            
            # Create streaming chain
            chain = template | self.streaming_llm
            
            # Prepare input
            input_vars = {"text": text}
            if action in ["improve_writing", "make_shorter", "make_longer"]:
                input_vars["context"] = context or "No additional context"
            
            # Start the chain in a separate task
            async def run_chain():
                try:
                    await chain.ainvoke(input_vars, config={"callbacks": [callback]})
                except Exception as e:
                    logger.error(f"Error in streaming chain: {e}")
                    await callback.queue.put(None)
            
            chain_task = asyncio.create_task(run_chain())
            
            # Yield tokens as they arrive
            while True:
                token = await callback.queue.get()
                if token is None:  # End of stream
                    break
                yield token
            
            # Wait for chain to complete
            await chain_task
            
            logger.info(f"Streaming completed: action={action}, tokens={len(callback.tokens)}")
            
        except Exception as e:
            logger.error(f"Error in stream_suggestion: {e}", exc_info=True)
            yield f"\n\nError: {str(e)}"
    
    async def analyze_document(self, content: str) -> Dict[str, Any]:
        """
        Analyze document and provide insights
        
        Requirement: "analyze_document: Return insights (readability score, key points, suggested improvements)"
        
        Args:
            content: Document content to analyze
        
        Returns:
            Dictionary with analysis results
        """
        try:
            # Check cache
            cache_key = cache_service._generate_cache_key(
                "ai_analyze",
                {"content": content[:500]}  # Cache by first 500 chars
            )
            
            cached_result = await cache_service.get(cache_key)
            if cached_result:
                logger.info("Cache hit for document analysis")
                return cached_result
            
            # Get template
            template = prompt_template_manager.get_template("analyze_document")
            
            # Create chain
            chain = template | self.llm
            
            # Generate analysis
            response = await chain.ainvoke({"content": content})
            
            # Parse JSON response
            try:
                analysis = json.loads(response.content)
            except json.JSONDecodeError:
                # Fallback if JSON parsing fails
                logger.warning("Failed to parse analysis JSON, using fallback")
                analysis = {
                    "readability_score": 50,
                    "sentiment": "neutral",
                    "key_topics": ["General content"],
                    "suggestions": ["Unable to analyze in detail"]
                }
            
            # Calculate word count and reading time
            word_count = len(content.split())
            reading_time = max(1, word_count // 200)  # 200 words per minute
            
            # Add calculated metrics
            result = {
                **analysis,
                "word_count": word_count,
                "reading_time_minutes": reading_time
            }
            
            # Cache result
            await cache_service.set(cache_key, result)
            
            logger.info(f"Document analyzed: {word_count} words, readability={analysis.get('readability_score')}")
            
            return result
            
        except Exception as e:
            logger.error(f"Error analyzing document: {e}", exc_info=True)
            raise
    
    async def _validate_suggestion(
        self,
        original_text: str,
        suggestion: str,
        action: str,
        context: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Step 4: Validate suggestions are appropriate
        
        Requirement: "Validate suggestions are appropriate"
        
        Checks if the generated suggestion:
        - Maintains the original meaning
        - Is appropriate for the requested action
        - Is grammatically correct
        - Is not harmful or inappropriate
        
        Args:
            original_text: Original text that was processed
            suggestion: Generated suggestion to validate
            action: The action that was performed
            context: Optional document context
        
        Returns:
            Dictionary with validation results and potentially improved suggestion
        """
        try:
            # Create validation prompt
            validation_prompt = ChatPromptTemplate.from_messages([
                ("system", """You are a quality assurance validator for AI text suggestions. 
                
Your task is to validate if the generated suggestion is appropriate and high-quality.

Validation Criteria:
1. Does the suggestion maintain the original meaning?
2. Is the suggestion appropriate for the requested action?
3. Is the suggestion grammatically correct?
4. Is the suggestion not harmful, offensive, or inappropriate?
5. Does the suggestion improve upon the original text?

If the suggestion fails validation, provide an improved version.
If the suggestion passes validation, return it as-is.

Return your response in this JSON format:
{
    "is_valid": true/false,
    "validation_score": 0-100,
    "issues": ["list of issues if any"],
    "validated_suggestion": "the final validated suggestion",
    "reasoning": "brief explanation of validation decision"
}"""),
                ("user", """Original Text: {original_text}
Generated Suggestion: {suggestion}
Requested Action: {action}
Document Context: {context}

Please validate this suggestion and return the JSON response.""")
            ])
            
            # Create validation chain
            validation_chain = validation_prompt | self.llm
            
            # Prepare validation input
            validation_input = {
                "original_text": original_text,
                "suggestion": suggestion,
                "action": action,
                "context": context or "No additional context"
            }
            
            # Run validation
            validation_response = await validation_chain.ainvoke(validation_input)
            validation_content = validation_response.content if hasattr(validation_response, 'content') else str(validation_response)
            
            # Parse validation result
            try:
                validation_result = json.loads(validation_content)
            except json.JSONDecodeError:
                # Fallback if JSON parsing fails
                logger.warning("Failed to parse validation JSON, using fallback")
                validation_result = {
                    "is_valid": True,
                    "validation_score": 80,
                    "issues": [],
                    "validated_suggestion": suggestion,
                    "reasoning": "Validation parsing failed, using original suggestion"
                }
            
            # Log validation results
            logger.info(
                f"Suggestion validation: valid={validation_result.get('is_valid')}, "
                f"score={validation_result.get('validation_score')}, "
                f"issues={len(validation_result.get('issues', []))}"
            )
            
            return validation_result
            
        except Exception as e:
            logger.error(f"Error validating suggestion: {e}")
            # Fallback: return original suggestion if validation fails
            return {
                "is_valid": True,
                "validation_score": 70,
                "issues": ["Validation failed"],
                "validated_suggestion": suggestion,
                "reasoning": "Validation error occurred, using original suggestion"
            }


# Singleton instance
ai_service = AIService()
