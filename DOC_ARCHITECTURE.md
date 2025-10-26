# Technical Documentation

## 🔌 Custom Plate Plugins

### EditorKit Configuration
- **Basic nodes**: Paragraphs, headings, lists, quotes
- **Rich formatting**: Bold, italic, underline, strikethrough
- **Advanced features**: Code blocks, tables, links, mentions
- **AI integration**: Slash commands, floating toolbar, AI suggestions

### Key Components
- **PlateEditor**: Main editor wrapper with keyboard shortcuts
- **AISidebar**: AI suggestion management and history
- **FloatingToolbar**: Context-aware formatting tools
- **WordCount**: Real-time statistics and reading time

## ⚙️ LangChain Chain Architecture

### 4-Step AI Pipeline
1. **Analyze Context**: Vector store retrieval for document context
2. **Determine Strategy**: Template selection based on action type
3. **Generate Suggestions**: LLM-powered content creation
4. **Validate Suggestions**: AI-powered quality and safety checks

### Backend Services
- **AIService**: Core LLM integration with streaming support
- **VectorStoreService**: FAISS-based context retrieval
- **RateLimiterMiddleware**: Endpoint-specific rate limiting
- **PromptTemplates**: Optimized prompts for each action type

## 🛠️ Technical Challenges Solved

### Rich Content Persistence
- **Problem**: Plate.js JSON structure vs plain text storage
- **Solution**: Full JSON serialization with block structure preservation
- **Result**: Headings, lists, and formatting maintained across sessions

### Async State Management
- **Problem**: Race conditions between React state updates and auto-save
- **Solution**: Direct save with updated content, bypassing async state
- **Result**: Reliable AI suggestion and undo functionality

### Rate Limiting Architecture
- **Problem**: Global rate limiting too restrictive for different endpoints
- **Solution**: Endpoint-specific sliding window algorithm
- **Result**: 10 requests/minute per endpoint with proper error handling

### Multi-Block AI Suggestions
- **Problem**: Complex selection handling across multiple editor blocks
- **Solution**: Range detection and smart block replacement
- **Result**: Seamless AI integration with rich content structure

## 🏗️ Architecture Patterns

### Frontend State Management
- **Simplified states**
- **Custom hooks**: Debouncing, performance monitoring, AI suggestions
- **Error boundaries**: Graceful error handling with user feedback

### Backend Design
- **Streaming support**: Real-time AI suggestion generation
- **Vector storage**: In-memory FAISS for context retrieval
- **Caching strategy**: Redis for performance optimization
