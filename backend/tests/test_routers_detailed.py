import os
import sys
import pytest
from unittest.mock import Mock, patch, AsyncMock
from fastapi.testclient import TestClient
from fastapi import HTTPException
import json

# Ensure backend root is on sys.path so 'app' package is importable
BACKEND_ROOT = os.path.dirname(os.path.dirname(__file__))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from app.main import app
from app.schemas import DocumentCreate, DocumentUpdate, AISuggestRequest


class TestDocumentsRouterDetailed:
    """Detailed tests for documents router"""
    
    @pytest.fixture
    def client(self):
        """Test client with unique IP to avoid rate limiting"""
        class ClientWithHeaders(TestClient):
            def request(self, method, url, *args, **kwargs):
                headers = kwargs.pop("headers", {}) or {}
                headers.setdefault("X-Forwarded-For", "127.0.0.10")
                return super().request(method, url, headers=headers, *args, **kwargs)
        return ClientWithHeaders(app)
    
    @pytest.fixture
    def sample_document_data(self):
        """Sample document creation data"""
        return {
            "title": "Test Document",
            "content": "This is a comprehensive test document with multiple paragraphs and detailed content for testing purposes."
        }
    
    @pytest.fixture
    def sample_document_response(self):
        """Sample document response"""
        return {
            "id": "test-doc-123",
            "title": "Test Document",
            "content": "This is a comprehensive test document with multiple paragraphs and detailed content for testing purposes.",
            "preview": "This is a comprehensive test document with multiple paragraphs and detailed content for testing purposes...",
            "created_at": "2024-01-01T00:00:00Z",
            "updated_at": "2024-01-01T00:00:00Z",
            "version": 1
        }
    
    def test_create_document_validation(self, client):
        """Test document creation with validation"""
        # Test empty title
        response = client.post("/api/documents", json={"title": "", "content": "test"})
        assert response.status_code == 422
        
        # Test missing title
        response = client.post("/api/documents", json={"content": "test"})
        assert response.status_code == 422
        
        # Test title too long
        long_title = "a" * 256
        response = client.post("/api/documents", json={"title": long_title, "content": "test"})
        assert response.status_code == 422
    
    def test_create_document_success(self, client, sample_document_data):
        """Test successful document creation"""
        # Mock the database dependency
        mock_db = Mock()
        mock_doc = Mock()
        mock_doc.id = "test-doc-123"
        mock_doc.title = sample_document_data["title"]
        mock_doc.content = sample_document_data["content"]
        mock_doc.preview = "This is a comprehensive test document..."
        mock_doc.created_at = "2024-01-01T00:00:00Z"
        mock_doc.updated_at = "2024-01-01T00:00:00Z"
        mock_doc.version = 1
        
        with patch('app.routers.documents.get_db', return_value=mock_db):
            with patch('app.routers.documents.DocumentService') as MockService:
                mock_service = Mock()
                mock_service.create_document = AsyncMock(return_value=mock_doc)
                MockService.return_value = mock_service
                
                response = client.post("/api/documents", json=sample_document_data)
                
                assert response.status_code == 201
                data = response.json()
                assert data["title"] == sample_document_data["title"]
                assert data["content"] == sample_document_data["content"]
                assert "id" in data
    
    def test_get_document_not_found(self, client):
        """Test getting non-existent document"""
        mock_db = Mock()
        with patch('app.routers.documents.get_db', return_value=mock_db):
            with patch('app.routers.documents.DocumentService') as MockService:
                mock_service = Mock()
                mock_service.get_document = AsyncMock(return_value=None)
                MockService.return_value = mock_service
                
                response = client.get("/api/documents/non-existent-id")
                assert response.status_code == 404
    
    def test_get_document_success(self, client, sample_document_response):
        """Test successful document retrieval"""
        mock_db = Mock()
        with patch('app.routers.documents.get_db', return_value=mock_db):
            with patch('app.routers.documents.DocumentService') as MockService:
                mock_service = Mock()
                mock_doc = Mock()
                mock_doc.id = sample_document_response["id"]
                mock_doc.title = sample_document_response["title"]
                mock_doc.content = sample_document_response["content"]
                mock_doc.preview = sample_document_response["preview"]
                mock_doc.created_at = sample_document_response["created_at"]
                mock_doc.updated_at = sample_document_response["updated_at"]
                mock_doc.version = sample_document_response["version"]
                
                mock_service.get_document = AsyncMock(return_value=mock_doc)
                MockService.return_value = mock_service
                
                response = client.get("/api/documents/test-doc-123")
                
                assert response.status_code == 200
                data = response.json()
                assert data["id"] == sample_document_response["id"]
                assert data["title"] == sample_document_response["title"]
                assert data["content"] == sample_document_response["content"]
                assert data["preview"] == sample_document_response["preview"]
                assert data["version"] == sample_document_response["version"]
    
    def test_update_document_partial(self, client):
        """Test partial document update"""
        update_data = {"title": "Updated Title"}
        mock_db = Mock()
        
        with patch('app.routers.documents.get_db', return_value=mock_db):
            with patch('app.routers.documents.DocumentService') as MockService:
                mock_service = Mock()
                mock_doc = Mock()
                mock_doc.id = "test-doc-123"
                mock_doc.title = "Updated Title"
                mock_doc.content = "Original content"
                mock_doc.preview = "Updated Title..."
                mock_doc.created_at = "2024-01-01T00:00:00Z"
                mock_doc.updated_at = "2024-01-01T00:00:00Z"
                mock_doc.version = 2
                
                mock_service.update_document = AsyncMock(return_value=mock_doc)
                MockService.return_value = mock_service
                
                response = client.put("/api/documents/test-doc-123", json=update_data)
                
                assert response.status_code == 200
                data = response.json()
                assert data["title"] == "Updated Title"
                assert data["content"] == "Original content"  # Should remain unchanged
    
    def test_delete_document_success(self, client):
        """Test successful document deletion"""
        mock_db = Mock()
        with patch('app.routers.documents.get_db', return_value=mock_db):
            with patch('app.routers.documents.DocumentService') as MockService:
                mock_service = Mock()
                mock_service.delete_document = AsyncMock(return_value=True)
                MockService.return_value = mock_service
                
                response = client.delete("/api/documents/test-doc-123")
                assert response.status_code == 204
    
    def test_list_documents_pagination(self, client):
        """Test document listing with pagination"""
        mock_db = Mock()
        with patch('app.routers.documents.get_db', return_value=mock_db):
            with patch('app.routers.documents.DocumentService') as MockService:
                mock_service = Mock()
                mock_docs = []
                for i in range(3):
                    mock_doc = Mock()
                    mock_doc.id = f"doc-{i}"
                    mock_doc.title = f"Document {i}"
                    mock_doc.content = f"Content {i}"
                    mock_doc.preview = f"Content {i}..."
                    mock_doc.created_at = "2024-01-01T00:00:00Z"
                    mock_doc.updated_at = "2024-01-01T00:00:00Z"
                    mock_doc.version = 1
                    mock_docs.append(mock_doc)
                mock_service.list_documents = AsyncMock(return_value=(mock_docs, 3))
                MockService.return_value = mock_service
                
                response = client.get("/api/documents?skip=0&limit=3")
                
                assert response.status_code == 200
                data = response.json()
                assert data["total"] == 3
                assert len(data["documents"]) == 3
    
    def test_list_documents_default_pagination(self, client):
        """Test document listing with default pagination"""
        mock_db = Mock()
        with patch('app.routers.documents.get_db', return_value=mock_db):
            with patch('app.routers.documents.DocumentService') as MockService:
                mock_service = Mock()
                mock_service.list_documents = AsyncMock(return_value=([], 0))
                MockService.return_value = mock_service
                
                response = client.get("/api/documents")
                
                assert response.status_code == 200
                # Should use default skip=0, limit=100
                mock_service.list_documents.assert_called_once_with(0, 100)


class TestAIRouterDetailed:
    """Detailed tests for AI router"""
    
    @pytest.fixture
    def client(self):
        """Test client with unique IP to avoid rate limiting"""
        class ClientWithHeaders(TestClient):
            def request(self, method, url, *args, **kwargs):
                headers = kwargs.pop("headers", {}) or {}
                headers.setdefault("X-Forwarded-For", "127.0.0.20")
                return super().request(method, url, headers=headers, *args, **kwargs)
        return ClientWithHeaders(app)
    
    def test_suggest_invalid_action(self, client):
        """Test AI suggest with invalid action"""
        payload = {"text": "Hello world", "action": "invalid_action"}
        response = client.post("/api/ai/suggest", json=payload)
        assert response.status_code == 422
        error_detail = response.json()["detail"]
        assert any("improve_writing" in str(error) for error in error_detail)
    
    def test_suggest_change_tone_missing_tone(self, client):
        """Test change_tone action without tone parameter"""
        payload = {"text": "Hello world", "action": "change_tone"}
        response = client.post("/api/ai/suggest", json=payload)
        assert response.status_code == 400
        assert "Tone is required" in response.json()["detail"]
    
    def test_suggest_change_tone_invalid_tone(self, client):
        """Test change_tone action with invalid tone"""
        payload = {
            "text": "Hello world", 
            "action": "change_tone", 
            "tone": "invalid_tone"
        }
        response = client.post("/api/ai/suggest", json=payload)
        assert response.status_code == 422
        error_detail = response.json()["detail"]
        assert any("professional" in str(error) for error in error_detail)

    def test_analyze_empty_content(self, client):
        """Test document analysis with empty content"""
        payload = {"content": ""}
        response = client.post("/api/ai/analyze", json=payload)
        assert response.status_code == 422  # Pydantic validation error
    
    def test_analyze_whitespace_content(self, client):
        """Test document analysis with whitespace-only content"""
        payload = {"content": "   \n\t   "}
        response = client.post("/api/ai/analyze", json=payload)
        assert response.status_code == 400
        assert "Content cannot be empty" in response.json()["detail"]
    
    def test_analyze_success(self, client):
        """Test successful document analysis"""
        with patch('app.routers.ai.ai_service') as mock_ai:
            mock_ai.analyze_document = AsyncMock(return_value={
                "readability_score": 75.5,
                "sentiment": "positive",
                "key_topics": ["AI", "technology", "innovation"],
                "suggestions": ["Improve clarity", "Add examples"],
                "word_count": 150,
                "reading_time_minutes": 1
            })
            
            payload = {"content": "This is a comprehensive document about AI technology and its applications in modern society."}
            response = client.post("/api/ai/analyze", json=payload)
            
            assert response.status_code == 200
            data = response.json()
            assert data["readability_score"] == 75.5
            assert data["sentiment"] == "positive"
            assert len(data["key_topics"]) == 3
            assert data["word_count"] == 150
    
    def test_stream_suggestion_success(self, client):
        """Test streaming AI suggestion"""
        with patch('app.services.ai_service.ai_service') as mock_ai:
            # Mock streaming response
            async def mock_stream(*args, **kwargs):
                tokens = ["This", " is", " a", " streamed", " response"]
                for token in tokens:
                    yield token
            
            mock_ai.stream_suggestion = mock_stream
            
            payload = {"text": "Hello world", "action": "improve_writing"}
            response = client.post("/api/ai/stream", json=payload)
            
            assert response.status_code == 200
            assert response.headers["content-type"] == "text/plain; charset=utf-8"
            assert "Cache-Control" in response.headers
     
    def test_ai_validation_error_handling(self, client):
        """Test AI validation error handling"""
        with patch('app.routers.ai.ai_service') as mock_ai:
            mock_ai.suggest = AsyncMock(side_effect=ValueError("Template error"))
            
            payload = {"text": "Hello world", "action": "improve_writing"}
            response = client.post("/api/ai/suggest", json=payload)
            
            assert response.status_code == 400