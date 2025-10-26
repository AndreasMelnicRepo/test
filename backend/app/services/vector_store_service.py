from typing import List, Optional, Dict
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import FAISS
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.schema import Document
import logging
import os
from app.config import settings

logger = logging.getLogger(__name__)


class VectorStoreService:
    """
    Service for managing vector store for document context retrieval
    
    Requirement: "Use a retrieval system to maintain document style consistency"
    Requirement: "Implement a simple vector store (can use in-memory FAISS)"
    """
    
    def __init__(self):
        self.embeddings = None
        self.vector_store = None
        self.text_splitter = None
        self._document_map: Dict[str, List[str]] = {}  # Track doc_id -> chunk_ids
        self._init_vector_store()
    
    def _init_vector_store(self):
        """
        Initialize vector store and embeddings
        
        Requirement: "Store document chunks" and "Retrieve relevant context"
        """
        try:
            # Initialize OpenAI embeddings
            self.embeddings = OpenAIEmbeddings(
                model=settings.EMBEDDING_MODEL,
                openai_api_key=settings.OPENAI_API_KEY
            )
            
            # Initialize text splitter for intelligent chunking
            self.text_splitter = RecursiveCharacterTextSplitter(
                chunk_size=1000,  # Characters per chunk
                chunk_overlap=200,  # Overlap for context continuity
                length_function=len,
                separators=["\n\n", "\n", ". ", " ", ""]
            )
            
            # Try to load existing vector store
            if os.path.exists(settings.VECTOR_STORE_PATH):
                try:
                    self.vector_store = FAISS.load_local(
                        settings.VECTOR_STORE_PATH,
                        self.embeddings,
                        allow_dangerous_deserialization=True
                    )
                    logger.info("Loaded existing FAISS vector store")
                except Exception as e:
                    logger.warning(f"Could not load vector store: {e}. Creating new one.")
                    self.vector_store = None
            
            logger.info("Vector store service initialized")
            
        except Exception as e:
            logger.error(f"Error initializing vector store: {e}")
            # Don't fail startup, just disable vector store features
            self.embeddings = None
            self.vector_store = None
    
    async def add_document(self, document_id: str, content: str) -> bool:
        """
        Add document to vector store
        
        Chunks the document and stores embeddings with metadata
        
        Args:
            document_id: Unique document identifier
            content: Document content
        
        Returns:
            True if successful
        """
        if not self.embeddings or not content.strip():
            return False
        
        try:
            # Remove existing document if present
            await self.remove_document(document_id)
            
            # Chunk the document
            chunks = self._chunk_document(content)
            
            if not chunks:
                logger.warning(f"No chunks created for document {document_id}")
                return False
            
            # Create Document objects with metadata
            documents = []
            chunk_ids = []
            
            for i, chunk in enumerate(chunks):
                chunk_id = f"{document_id}_chunk_{i}"
                chunk_ids.append(chunk_id)
                
                doc = Document(
                    page_content=chunk,
                    metadata={
                        "document_id": document_id,
                        "chunk_id": chunk_id,
                        "chunk_index": i,
                        "total_chunks": len(chunks)
                    }
                )
                documents.append(doc)
            
            # Add to vector store
            if self.vector_store is None:
                # Create new vector store
                self.vector_store = FAISS.from_documents(documents, self.embeddings)
            else:
                # Add to existing vector store
                self.vector_store.add_documents(documents)
            
            # Track chunks for this document
            self._document_map[document_id] = chunk_ids
            
            # Persist vector store
            self._save_vector_store()
            
            logger.info(f"Added document {document_id} with {len(chunks)} chunks")
            return True
            
        except Exception as e:
            logger.error(f"Error adding document to vector store: {e}")
            return False
    
    async def search_similar(
        self, 
        query: str, 
        k: int = 3,
        filter_metadata: Optional[dict] = None
    ) -> List[Dict]:
        """
        Search for similar content in vector store
        
        Requirement: "Retrieve relevant context for AI suggestions"
        
        Args:
            query: Query text
            k: Number of results to return
            filter_metadata: Optional metadata filter
        
        Returns:
            List of similar chunks with metadata
        """
        if not self.vector_store or not query.strip():
            return []
        
        try:
            # Search for similar documents
            if filter_metadata:
                results = self.vector_store.similarity_search(
                    query,
                    k=k,
                    filter=filter_metadata
                )
            else:
                results = self.vector_store.similarity_search(query, k=k)
            
            # Format results
            formatted_results = []
            for doc in results:
                formatted_results.append({
                    "content": doc.page_content,
                    "metadata": doc.metadata
                })
            
            logger.debug(f"Found {len(formatted_results)} similar chunks for query")
            return formatted_results
            
        except Exception as e:
            logger.error(f"Error searching vector store: {e}")
            return []
    
    async def remove_document(self, document_id: str) -> bool:
        """
        Remove document from vector store
        
        Args:
            document_id: Document to remove
        
        Returns:
            True if removed
        """
        if document_id not in self._document_map:
            return False
        
        try:
            # Note: FAISS doesn't support deletion, so we'd need to rebuild
            # For now, just remove from tracking
            # In production, consider using a vector DB that supports deletion
            del self._document_map[document_id]
            
            logger.info(f"Removed document {document_id} from tracking")
            return True
            
        except Exception as e:
            logger.error(f"Error removing document: {e}")
            return False
    
    async def update_document(self, document_id: str, content: str) -> bool:
        """
        Update document in vector store
        
        Args:
            document_id: Document to update
            content: New content
        
        Returns:
            True if successful
        """
        # Simply remove and re-add
        await self.remove_document(document_id)
        return await self.add_document(document_id, content)
    
    def _chunk_document(self, content: str) -> List[str]:
        """
        Split document into chunks for embedding
        
        Uses RecursiveCharacterTextSplitter for intelligent chunking
        """
        if not self.text_splitter:
            return []
        
        try:
            chunks = self.text_splitter.split_text(content)
            return chunks
        except Exception as e:
            logger.error(f"Error chunking document: {e}")
            return []
    
    def _save_vector_store(self):
        """Save vector store to disk"""
        if not self.vector_store:
            return
        
        try:
            os.makedirs(settings.VECTOR_STORE_PATH, exist_ok=True)
            self.vector_store.save_local(settings.VECTOR_STORE_PATH)
            logger.debug("Vector store saved to disk")
        except Exception as e:
            logger.error(f"Error saving vector store: {e}")
    
    async def get_document_context(
        self, 
        query: str, 
        document_id: Optional[str] = None
    ) -> str:
        """
        Get relevant context for a query
        
        Requirement: "Pass the entire document context (not just selected text)"
        
        Args:
            query: Query to find context for
            document_id: Optional document ID to filter by
        
        Returns:
            Concatenated relevant context
        """
        filter_metadata = {"document_id": document_id} if document_id else None
        
        results = await self.search_similar(
            query, 
            k=3,
            filter_metadata=filter_metadata
        )
        
        if not results:
            return "No additional context available."
        
        # Concatenate results
        context_parts = [r["content"] for r in results]
        return "\n\n".join(context_parts)


# Singleton instance
vector_store_service = VectorStoreService()

