# AI-Powered Document Editor

A modern document editor with AI-powered writing assistance, built with React, TypeScript, and FastAPI.

## 🚀 Quick Setup

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# create insert OPENAI key in .env file
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Access the app at `http://localhost:5173`

## 🏗️ Architecture Decisions

### Frontend
- **React 19** with TypeScript for type safety
- **Plate.js** for rich text editing with block-based structure
- **React Query** for server state management and caching
- **Tailwind CSS** for styling with custom design system
- **Vitest** for testing with 60% coverage requirement

### Backend
- **FastAPI** with automatic API documentation
- **LangChain** for AI pipeline with 4-step chain (Analyze → Strategy → Generate → Validate)
- **FAISS** for vector-based context retrieval
- **Redis** for caching and rate limiting
- **Sliding window rate limiting** (10 requests/minute per endpoint)

### Key Features
- **Rich content persistence** as JSON structure
- **Real-time AI suggestions** with streaming support
- **Keyboard-only typing detection** to prevent false triggers
- **Auto-save with debouncing** for optimal UX
- **Rate limit handling** with user-friendly error messages

## 🔮 Future Improvements

- **Real-time collaboration** with WebSocket support
- **Export capabilities** (PDF, Word, Markdown)
- **Mobile responsiveness** improvements
- **Offline support** with service workers

## 📊 Testing

```bash
npm run test          # Run tests
pytest
```

## TIME: 5.5 hours