from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List, Tuple
from datetime import datetime
import logging
import re

from app.models.document import Document
from app.schemas import DocumentCreate, DocumentUpdate
from app.services.vector_store_service import vector_store_service

logger = logging.getLogger(__name__)


class DocumentService:
    """
    Service for document CRUD operations
    
    Requirement: API endpoints for document management
    """
    
    def __init__(self, db: Session):
        self.db = db
    
    async def create_document(self, document_data: DocumentCreate) -> Document:
        """
        Create a new document
        
        Args:
            document_data: Document creation data
        
        Returns:
            Created document
        """
        try:
            # Generate preview from content
            preview = self._generate_preview(document_data.content)
            
            # Create document
            document = Document(
                title=document_data.title,
                content=document_data.content,
                preview=preview,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
                version=1
            )
            
            self.db.add(document)
            self.db.commit()
            self.db.refresh(document)
            
            # Add to vector store for context-aware AI
            # Requirement: "Store document chunks"
            if document.content.strip():
                await vector_store_service.add_document(
                    document.id,
                    document.content
                )
            
            logger.info(f"Document created: {document.id}")
            return document
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"Error creating document: {e}")
            raise
    
    async def get_document(self, document_id: str) -> Optional[Document]:
        """
        Get document by ID
        
        Args:
            document_id: Document ID
        
        Returns:
            Document or None if not found
        """
        try:
            document = self.db.query(Document).filter(
                Document.id == document_id
            ).first()
            
            if document:
                logger.debug(f"Document retrieved: {document_id}")
            else:
                logger.warning(f"Document not found: {document_id}")
            
            return document
            
        except Exception as e:
            logger.error(f"Error retrieving document: {e}")
            raise
    
    async def list_documents(
        self, 
        skip: int = 0, 
        limit: int = 100
    ) -> Tuple[List[Document], int]:
        """
        List all documents with pagination
        
        Returns mock documents if no real documents exist
        
        Args:
            skip: Number of documents to skip
            limit: Maximum number of documents to return
        
        Returns:
            Tuple of (documents list, total count)
        """
        try:
            # Get total count
            total = self.db.query(func.count(Document.id)).scalar()
            
            # Get paginated documents, ordered by most recently updated
            documents = (
                self.db.query(Document)
                .order_by(Document.updated_at.desc())
                .offset(skip)
                .limit(limit)
                .all()
            )
            
            # Return empty list if no documents exist
            if total == 0:
                logger.info("No documents found, returning empty list")
                return [], 0
            
            logger.debug(f"Listed {len(documents)} documents (total: {total})")
            return documents, total
            
        except Exception as e:
            logger.error(f"Error listing documents: {e}")
            raise
    
    async def update_document(
        self, 
        document_id: str, 
        document_data: DocumentUpdate
    ) -> Optional[Document]:
        """
        Update document
        
        Args:
            document_id: Document ID
            document_data: Update data
        
        Returns:
            Updated document or None if not found
        """
        try:
            document = await self.get_document(document_id)
            
            if not document:
                return None
            
            # Update fields if provided
            if document_data.title is not None:
                document.title = document_data.title
            
            content_updated = False
            if document_data.content is not None:
                document.content = document_data.content
                document.preview = self._generate_preview(document_data.content)
                content_updated = True
            
            # Increment version and update timestamp
            document.version += 1
            document.updated_at = datetime.utcnow()
            
            self.db.commit()
            self.db.refresh(document)
            
            # Update vector store if content changed
            # Requirement: "Use a retrieval system to maintain document style consistency"
            if content_updated and document.content.strip():
                await vector_store_service.update_document(
                    document.id,
                    document.content
                )
            
            logger.info(f"Document updated: {document_id} (version {document.version})")
            return document
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"Error updating document: {e}")
            raise
    
    async def delete_document(self, document_id: str) -> bool:
        """
        Delete document
        
        Args:
            document_id: Document ID
        
        Returns:
            True if deleted, False if not found
        """
        try:
            document = await self.get_document(document_id)
            
            if not document:
                return False
            
            # Remove from vector store
            await vector_store_service.remove_document(document_id)
            
            # Delete from database
            self.db.delete(document)
            self.db.commit()
            
            logger.info(f"Document deleted: {document_id}")
            return True
            
        except Exception as e:
            self.db.rollback()
            logger.error(f"Error deleting document: {e}")
            raise
    
    
    def _generate_preview(self, content: str, max_length: int = 200) -> str:
        """
        Generate preview text from content
        
        Args:
            content: Full document content
            max_length: Maximum preview length
        
        Returns:
            Preview string
        """
        if not content:
            return ""
        
        # Remove markdown formatting and extra whitespace
        clean_content = re.sub(r'[#*`]', '', content)
        clean_content = re.sub(r'\s+', ' ', clean_content).strip()
        
        # Truncate at word boundary
        if len(clean_content) <= max_length:
            return clean_content
        
        truncated = clean_content[:max_length]
        last_space = truncated.rfind(' ')
        
        if last_space > 0:
            return truncated[:last_space] + "..."
        
        return truncated + "..."

