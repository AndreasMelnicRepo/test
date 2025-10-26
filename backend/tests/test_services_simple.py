import os
import sys
import pytest
from unittest.mock import Mock, patch, AsyncMock
from datetime import datetime

# Ensure backend root is on sys.path so 'app' package is importable
BACKEND_ROOT = os.path.dirname(os.path.dirname(__file__))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from app.services.document_service import DocumentService
from app.schemas import DocumentCreate


class TestDocumentServiceSimple:
    """Simple tests for DocumentService"""
    
    def test_generate_preview_short(self):
        """Test preview generation for short content"""
        service = DocumentService(Mock())
        content = "Short content"
        preview = service._generate_preview(content)
        
        assert preview == content
        assert not preview.endswith("...")
    
    def test_generate_preview_long(self):
        """Test preview generation for long content"""
        service = DocumentService(Mock())
        content = "This is a long document with multiple sentences. " * 10
        preview = service._generate_preview(content)
        
        assert len(preview) <= 200
        assert preview.endswith("...")
    
    def test_create_document_basic(self):
        """Test basic document creation"""
        import asyncio
        
        async def _test():
            mock_db = Mock()
            service = DocumentService(mock_db)
            
            doc_data = DocumentCreate(title="Test", content="Content")
            
            with patch('app.services.document_service.Document') as MockDocument:
                mock_doc = Mock()
                mock_doc.id = "test-123"
                mock_doc.title = "Test"
                mock_doc.content = "Content"
                MockDocument.return_value = mock_doc
                
                with patch.object(service, '_generate_preview', return_value="Preview"):
                    with patch('app.services.document_service.datetime') as mock_datetime:
                        mock_datetime.utcnow.return_value = datetime.utcnow()
                        
                        result = await service.create_document(doc_data)
                        
                        assert result == mock_doc
                        mock_db.add.assert_called_once()
                        mock_db.commit.assert_called_once()
        
        asyncio.run(_test())


class TestCacheServiceSimple:
    """Simple tests for CacheService"""
    
    def test_generate_cache_key(self):
        """Test cache key generation"""
        from app.services.cache_service import CacheService
        
        service = CacheService()
        data = {"text": "hello", "action": "improve"}
        key = service._generate_cache_key("test", data)
        
        assert key.startswith("test:")
        assert len(key) > 10
    
    def test_generate_cache_key_deterministic(self):
        """Test that cache key generation is deterministic"""
        from app.services.cache_service import CacheService
        
        service = CacheService()
        data = {"text": "hello", "action": "improve"}
        key1 = service._generate_cache_key("test", data)
        key2 = service._generate_cache_key("test", data)
        
        assert key1 == key2
