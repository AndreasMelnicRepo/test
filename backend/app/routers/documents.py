from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from typing import List
from app.schemas import (
    DocumentCreate,
    DocumentUpdate,
    DocumentResponse,
    DocumentListResponse
)
from app.services.document_service import DocumentService
from app.database import get_db
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("", response_model=DocumentResponse, status_code=201)
async def create_document(
    document: DocumentCreate,
    db: Session = Depends(get_db)
):
    """
    Create a new document
    
    Requirement: "POST /api/documents"
    
    Args:
        document: Document data
        db: Database session
    
    Returns:
        Created document
    """
    try:
        service = DocumentService(db)
        created_doc = await service.create_document(document)
        return created_doc
    except Exception as e:
        logger.error(f"Error creating document: {e}")
        raise HTTPException(status_code=500, detail="Failed to create document")


@router.get("", response_model=DocumentListResponse)
async def list_documents(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    List all documents with pagination
    
    Requirement: "GET /api/documents"
    
    Args:
        skip: Number of documents to skip
        limit: Maximum number to return
        db: Database session
    
    Returns:
        Paginated list of documents
    """
    try:
        service = DocumentService(db)
        documents, total = await service.list_documents(skip, limit)
        
        return DocumentListResponse(
            documents=documents,
            total=total
        )
    except Exception as e:
        logger.error(f"Error listing documents: {e}")
        raise HTTPException(status_code=500, detail="Failed to list documents")


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: str,
    db: Session = Depends(get_db)
):
    """
    Get document by ID
    
    Requirement: "GET /api/documents/{id}"
    
    Args:
        document_id: Document ID
        db: Database session
    
    Returns:
        Document
    
    Raises:
        404: Document not found
    """
    try:
        service = DocumentService(db)
        document = await service.get_document(document_id)
        
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return document
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving document: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve document")


@router.put("/{document_id}", response_model=DocumentResponse)
async def update_document(
    document_id: str,
    document: DocumentUpdate,
    db: Session = Depends(get_db)
):
    """
    Update document
    
    Requirement: "PUT /api/documents/{id}"
    
    Updates document and refreshes vector store embeddings
    
    Args:
        document_id: Document ID
        document: Update data
        db: Database session
    
    Returns:
        Updated document
    
    Raises:
        404: Document not found
    """
    try:
        service = DocumentService(db)
        updated_doc = await service.update_document(document_id, document)
        
        if not updated_doc:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return updated_doc
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating document: {e}")
        raise HTTPException(status_code=500, detail="Failed to update document")


@router.delete("/{document_id}", status_code=204)
async def delete_document(
    document_id: str,
    db: Session = Depends(get_db)
):
    """
    Delete document
    
    Also removes from vector store
    
    Args:
        document_id: Document ID
        db: Database session
    
    Returns:
        No content on success
    
    Raises:
        404: Document not found
    """
    try:
        service = DocumentService(db)
        deleted = await service.delete_document(document_id)
        
        if not deleted:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return None
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting document: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete document")

