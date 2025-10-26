from langchain.prompts import ChatPromptTemplate
from typing import Dict, Optional
import logging

logger = logging.getLogger(__name__)


class PromptTemplateManager:
    """
    Centralized manager for AI prompt templates
    
    Requirement: "Implement prompt templates management system"
    """
    
    def __init__(self):
        self.templates: Dict[str, ChatPromptTemplate] = {}
        self._init_templates()
    
    def _init_templates(self):
        """
        Initialize all prompt templates
        
        Each action has a specific prompt optimized for that task
        Requirement: "Each action should use a different prompt template"
        """
        
        # IMPROVE WRITING: Grammar, clarity, and flow
        self.templates["improve_writing"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert writing assistant. Improve the given text by:
- Fixing grammar and spelling errors
- Enhancing clarity and flow
- Making it more concise and impactful
- Improving sentence structure
- Preserving the original meaning and tone

Return ONLY the improved text, no explanations or comments."""),
            ("user", """Document context:
{context}

Text to improve:
{text}"""),
        ])
        
        # MAKE SHORTER: Condense without losing meaning
        self.templates["make_shorter"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert editor. Condense the given text while:
- Preserving all key information and meaning
- Maintaining clarity and readability
- Keeping the original tone
- Removing redundancy and verbosity

Make it significantly shorter but complete. Return ONLY the shortened text."""),
            ("user", """Document context:
{context}

Text to shorten:
{text}"""),
        ])
        
        # MAKE LONGER: Expand with relevant details
        self.templates["make_longer"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert writer. Expand the given text by:
- Adding relevant details and examples
- Elaborating on key points
- Maintaining coherence with the document context
- Keeping the same tone and style
- Making it more comprehensive without being repetitive

Return ONLY the expanded text."""),
            ("user", """Document context:
{context}

Text to expand:
{text}"""),
        ])
        
        # CHANGE TONE: Professional
        self.templates["change_tone_professional"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert business writer. Rewrite the text in a professional tone:
- Use formal language and business vocabulary
- Remove casual expressions and slang
- Maintain appropriate formality
- Keep the core message intact
- Make it suitable for professional/business contexts

Return ONLY the rewritten text."""),
            ("user", """Text to make professional:
{text}"""),
        ])
        
        # CHANGE TONE: Casual
        self.templates["change_tone_casual"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert conversational writer. Rewrite the text in a casual, relaxed tone:
- Use everyday language and conversational expressions
- Make it feel natural and approachable
- Remove overly formal language
- Keep the core message intact
- Make it feel like friendly conversation

Return ONLY the rewritten text."""),
            ("user", """Text to make casual:
{text}"""),
        ])
        
        # CHANGE TONE: Friendly
        self.templates["change_tone_friendly"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert at warm, engaging writing. Rewrite the text in a friendly tone:
- Use warm, welcoming language
- Add enthusiasm where appropriate
- Make it personable and approachable
- Keep the core message intact
- Balance friendliness with professionalism

Return ONLY the rewritten text."""),
            ("user", """Text to make friendly:
{text}"""),
        ])
        
        # FIX GRAMMAR: Only grammatical corrections
        self.templates["fix_grammar"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert grammar and spelling checker. Fix ONLY grammatical and spelling errors:
- Correct grammar mistakes
- Fix spelling errors
- Correct punctuation
- Fix verb tenses and subject-verb agreement
- DO NOT change the tone, style, or structure unless grammatically necessary

Return ONLY the corrected text."""),
            ("user", """Text to fix:
{text}"""),
        ])
        
        # ANALYZE DOCUMENT: Return insights
        self.templates["analyze_document"] = ChatPromptTemplate.from_messages([
            ("system", """You are an expert document analyst. Analyze the document and provide:
1. Readability assessment (score 0-100, where 100 is most readable)
2. Overall sentiment (positive/neutral/negative)
3. Key topics (3-5 main topics)
4. Specific suggestions for improvement (3-5 actionable suggestions)

Return a JSON object with this structure:
{{
    "readability_score": <number>,
    "sentiment": "<positive|neutral|negative>",
    "key_topics": ["<topic1>", "<topic2>", ...],
    "suggestions": ["<suggestion1>", "<suggestion2>", ...]
}}"""),
            ("user", """Document to analyze:
{content}"""),
        ])
    
    def get_template(self, action: str, tone: Optional[str] = None) -> ChatPromptTemplate:
        """
        Get template by action name
        
        Args:
            action: Action type (improve_writing, make_shorter, etc.)
            tone: Optional tone for change_tone action
        
        Returns:
            ChatPromptTemplate for the action
        
        Raises:
            ValueError: If template not found
        """
        # Handle tone-specific templates
        if action == "change_tone" and tone:
            template_key = f"change_tone_{tone}"
            if template_key in self.templates:
                return self.templates[template_key]
        
        if action in self.templates:
            return self.templates[action]
        
        # List available templates for error message
        available = list(self.templates.keys())
        raise ValueError(
            f"Template '{action}' not found. Available templates: {available}"
        )
    
    def get_tone_template(self, tone: str) -> ChatPromptTemplate:
        """
        Get template for specific tone
        
        Args:
            tone: Tone type (professional, casual, friendly)
        
        Returns:
            ChatPromptTemplate for the tone
        """
        return self.get_template("change_tone", tone)


# Singleton instance
prompt_template_manager = PromptTemplateManager()

