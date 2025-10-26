from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime


# Document Schemas
class DocumentBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: str = Field(default="")


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    content: Optional[str] = None


class DocumentResponse(DocumentBase):
    id: str
    preview: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    version: int
    
    class Config:
        from_attributes = True


class DocumentListResponse(BaseModel):
    documents: list[DocumentResponse]
    total: int


# AI Schemas
class AISuggestRequest(BaseModel):
    text: str = Field(..., min_length=1)
    action: Literal[
        "improve_writing",
        "make_shorter",
        "make_longer",
        "change_tone",
        "fix_grammar"
    ]
    context: Optional[str] = None
    tone: Optional[Literal["professional", "casual", "friendly"]] = None


class AISuggestResponse(BaseModel):
    suggestion: str
    original_text: str
    action: str
    token_count: int
    metadata: Optional[dict] = None


class AIAnalyzeRequest(BaseModel):
    content: str = Field(..., min_length=1)


class AIAnalyzeResponse(BaseModel):
    readability_score: float
    sentiment: Literal["positive", "neutral", "negative"]
    key_topics: list[str]
    suggestions: list[str]
    word_count: int
    reading_time_minutes: int


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    context: str
    conversation_history: Optional[list[dict]] = None


class AIChatResponse(BaseModel):
    response: str
    conversation_id: str


# Health Check Schema
class HealthCheckResponse(BaseModel):
    status: str
    version: str
    dependencies: dict[str, str]
