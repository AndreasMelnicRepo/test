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
            
            # If no documents exist, return mock documents
            if total == 0:
                mock_documents = self._get_mock_documents()
                logger.info("No documents found, returning mock documents")
                return mock_documents, len(mock_documents)
            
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
    
    def _get_mock_documents(self) -> List[Document]:
        """
        Generate mock documents for demonstration
        
        Returns:
            List of mock Document objects
        """
        from uuid import uuid4
        
        mock_data = [
            {
                "title": "Welcome to AI Editor",
                "content": """# Welcome to AI Editor

This is a powerful AI-powered document editor built with modern technologies.

## Features

- **Rich Text Editing**: Full Plate.js integration with formatting options
- **AI Assistance**: Get suggestions for improving your writing
- **Real-time Collaboration**: Work together with your team
- **Smart Analytics**: Track your writing progress and readability

## Getting Started

1. Create a new document
2. Start writing your content
3. Use AI features to enhance your text
4. Save and share your work

Try selecting text to see the floating toolbar with AI options!""",
                "preview": "Welcome to AI Editor - This is a powerful AI-powered document editor built with modern technologies. Features include rich text editing, AI assistance, real-time collaboration, and smart analytics...",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "version": 1
            },
            {
                "title": "Project Requirements",
                "content": """# Project Requirements Document

## Overview
This document outlines the requirements for our new product launch.

## Key Objectives
- Increase user engagement by 40%
- Improve conversion rates by 25%
- Reduce customer support tickets by 30%

## Technical Requirements
- Mobile-first responsive design
- Real-time data synchronization
- Advanced analytics dashboard
- Integration with third-party APIs

## Timeline
- Phase 1: Research and Planning (2 weeks)
- Phase 2: Development (6 weeks)
- Phase 3: Testing and Deployment (2 weeks)

## Success Metrics
- User satisfaction score > 4.5/5
- Page load time < 2 seconds
- 99.9% uptime availability""",
                "preview": "Project Requirements Document - This document outlines the requirements for our new product launch. Key objectives include increasing user engagement by 40%, improving conversion rates by 25%...",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "version": 1
            },
            {
                "title": "Meeting Notes - Q4 Planning",
                "content": """# Q4 Planning Meeting Notes

**Date**: October 15, 2024  
**Attendees**: Sarah, Mike, Alex, Jennifer

## Key Discussion Points

### Budget Allocation
- Marketing: $50,000
- Development: $75,000
- Operations: $25,000

### Upcoming Features
1. **Advanced Search**: Implement full-text search across all documents
2. **Team Collaboration**: Add real-time editing capabilities
3. **AI Enhancements**: Improve suggestion accuracy and speed
4. **Mobile App**: Launch iOS and Android applications

### Action Items
- [ ] Sarah: Finalize marketing strategy by Friday
- [ ] Mike: Complete technical architecture review
- [ ] Alex: Prepare user research findings
- [ ] Jennifer: Update project timeline

## Next Meeting
**When**: October 22, 2024 at 2:00 PM  
**Agenda**: Review progress on action items and discuss Q1 roadmap""",
                "preview": "Q4 Planning Meeting Notes - Date: October 15, 2024. Attendees: Sarah, Mike, Alex, Jennifer. Key discussion points include budget allocation, upcoming features like advanced search and team collaboration...",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "version": 1
            },
            {
                "title": "Creative Writing - The Digital Age",
                "content": """# The Digital Age: A Reflection

The world has changed dramatically in the past two decades. What once seemed like science fiction has become our everyday reality. We carry supercomputers in our pockets, communicate instantly across continents, and have access to the sum of human knowledge at our fingertips.

## The Paradox of Connection

Yet, despite being more connected than ever, many of us feel more isolated. Social media promises to bring us together, but often leaves us feeling more alone. We have hundreds of "friends" online, but struggle to maintain deep, meaningful relationships.

## The Information Overload

The internet has democratized information, but it has also created an overwhelming flood of content. We're constantly bombarded with news, updates, and notifications. The challenge is no longer finding information—it's filtering through the noise to find what truly matters.

## Finding Balance

Perhaps the key to thriving in the digital age isn't about rejecting technology, but about learning to use it mindfully. We need to be intentional about our digital consumption, creating boundaries that protect our mental health and relationships.

The future belongs to those who can harness the power of technology while maintaining their humanity.""",
                "preview": "The Digital Age: A Reflection - The world has changed dramatically in the past two decades. What once seemed like science fiction has become our everyday reality. We carry supercomputers in our pockets...",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "version": 1
            },
            {
                "title": "Technical Documentation - API Reference",
                "content": """# API Reference Documentation

## Authentication

All API requests require authentication using Bearer tokens.

```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \\
     https://api.example.com/v1/documents
```

## Endpoints

### GET /api/documents
Retrieve a list of all documents.

**Parameters:**
- `skip` (optional): Number of documents to skip (default: 0)
- `limit` (optional): Maximum number of documents to return (default: 100)

**Response:**
```json
{
  "documents": [...],
  "total": 42
}
```

### POST /api/documents
Create a new document.

**Request Body:**
```json
{
  "title": "Document Title",
  "content": "Document content here..."
}
```

### PUT /api/documents/{id}
Update an existing document.

### DELETE /api/documents/{id}
Delete a document.

## Error Handling

All errors follow a consistent format:

```json
{
  "detail": "Error message",
  "status_code": 400
}
```

## Rate Limiting

API requests are limited to 10 requests per minute per IP address.""",
                "preview": "API Reference Documentation - All API requests require authentication using Bearer tokens. Endpoints include GET /api/documents, POST /api/documents, PUT /api/documents/{id}, and DELETE /api/documents/{id}...",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "version": 1
            }
        ]
        
        # Create Document objects from mock data
        mock_documents = []
        for data in mock_data:
            document = Document(
                id=str(uuid4()),
                title=data["title"],
                content=data["content"],
                preview=data["preview"],
                created_at=data["created_at"],
                updated_at=data["updated_at"],
                version=data["version"]
            )
            mock_documents.append(document)
        
        return mock_documents
    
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

