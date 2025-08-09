# Presly - AI-Powered Presentation Generator

## Project Overview

Presly is a Next.js 13 application that uses AI to help users create presentations through conversational interactions. The application features a chatbot that guides users through the presentation creation process and generates Reveal.js-based HTML presentations with PPTX download functionality.

## Understanding & Requirements

### Core Features
1. **Simple Chatbot Interface**
   - Clean, minimal input interface
   - Real-time conversation with AI
   - Leading questions to guide presentation creation
   - Chat memory/history preservation

2. **AI-Powered Presentation Generation**
   - Uses OpenAI GPT-4o Mini for conversation and content generation
   - LangChain integration for advanced AI workflows
   - Intelligent questioning to understand user's presentation needs
   - Automatic slide content and structure generation

3. **Presentation Output**
   - Generates HTML presentations using Reveal.js
   - Saves complete HTML presentations in MongoDB with unique IDs
   - Clean, professional slide design
   - Download functionality to convert slides to PPTX format
   - Each Reveal.js slide becomes a PowerPoint slide
   - Shareable presentation URLs via unique IDs

4. **Presentation Viewing**
   - Dynamic route `/presentation/[id]` for viewing saved presentations
   - Fetches HTML content from database using presentation ID
   - Renders presentations using `dangerouslySetInnerHTML`
   - Direct sharing and access to presentations

5. **Data Persistence**
   - MongoDB integration for storing chat history and presentations
   - Complete HTML presentation storage with metadata
   - User session management
   - Conversation memory across sessions

### Design System
- **Primary Color**: Black (#000000)
- **Secondary Colors**: Gray shades (#333, #666, #999, #ccc)
- **Background**: White (#ffffff)
- **Typography**: Clean, modern fonts
- **Layout**: Minimal, focused design

### Technology Stack

#### Frontend
- **Next.js 13** (App Router)
- **React** with TypeScript
- **Tailwind CSS** for styling
- **Reveal.js** for presentation rendering
- **React components** for UI

#### Backend
- **Next.js API Routes**
- **LangChain** for AI workflow management
- **OpenAI API** (GPT-4o Mini)
- **MongoDB** for data storage
- **Mongoose** for MongoDB ODM

#### External Services
- **MongoDB Atlas** (Database)
- **OpenAI API** (AI Processing)

## Implementation Plan

### Phase 1: Project Setup
1. Initialize Next.js 13 project with TypeScript
2. Install and configure dependencies:
   - LangChain
   - OpenAI SDK
   - MongoDB/Mongoose
   - Tailwind CSS
   - Reveal.js
   - PPTX generation library
3. Set up project structure and configuration files

### Phase 2: Database & API Setup
1. Configure MongoDB connection
2. Create database schemas for:
   - Chat conversations
   - User sessions
   - Generated presentations
3. Set up API routes for:
   - Chat interactions
   - Presentation generation
   - Presentation retrieval by ID
   - PPTX download

### Phase 3: Frontend Development
1. Create main chat interface
2. Design conversation UI components
3. Implement real-time chat functionality
4. Build presentation preview component
5. Add download functionality

### Phase 4: AI Integration
1. Set up LangChain with OpenAI
2. Create conversation flow for presentation planning
3. Implement slide content generation
4. Add memory and context management

### Phase 5: Presentation Generation
1. Integrate Reveal.js for HTML presentations
2. Create dynamic slide templates
3. Implement PPTX conversion functionality
4. Add download and sharing features

### Phase 6: Polish & Optimization
1. Styling and responsive design
2. Error handling and user feedback
3. Performance optimization
4. Testing and debugging

## Configuration

### Environment Variables
- MongoDB Connection: `mongodb+srv://arabicarena:PkV3TWWwnjbhC8p0@cluster0.tlx307v.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`
- Database Name: `SlidesAi`
- OpenAI API Key: `YOUR_OPENAI_API_KEY` (set in environment variables)
- OpenAI Model: `gpt-4o-mini`

## File Structure (Planned)
```
SlidesMaker/
├── README.md
├── package.json
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── .env.local
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── presentation/
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   └── api/
│   │       ├── chat/
│   │       ├── generate/
│   │       ├── presentation/
│   │       │   └── [id]/
│   │       └── download/
│   ├── components/
│   │   ├── ChatInterface.tsx
│   │   ├── MessageBubble.tsx
│   │   ├── PresentationPreview.tsx
│   │   └── DownloadButton.tsx
│   ├── lib/
│   │   ├── mongodb.ts
│   │   ├── openai.ts
│   │   ├── langchain.ts
│   │   └── reveal.ts
│   ├── models/
│   │   ├── Conversation.ts
│   │   └── Presentation.ts
│   └── types/
│       └── index.ts
└── public/
    ├── reveal.js/
    └── templates/
```

## User Flow
1. User visits the application
2. Greeted by AI chatbot with introduction
3. Chatbot asks about presentation topic, audience, duration, etc.
4. User responds to questions in natural language
5. AI generates slide structure and content suggestions
6. User can refine and approve the presentation
7. System generates Reveal.js HTML presentation and saves it to database with unique ID
8. User receives shareable presentation URL (`/presentation/[id]`)
9. User can preview slides, share the URL, and download as PPTX
10. Anyone with the URL can view the presentation via the dynamic route

## Success Criteria
- [x] Clean, functional chatbot interface
- [x] Successful AI conversation flow
- [x] Dynamic Reveal.js presentation generation
- [x] PPTX download functionality
- [x] MongoDB integration for persistence
- [x] Responsive design with specified color scheme
- [x] Error handling and user feedback

## Authentication System

### Recent Improvements

The authentication system has been enhanced with the following features:

1. **Automatic Token Refresh**: Tokens are automatically refreshed before expiration (within 5 minutes)
2. **Longer Session Duration**: Sessions now persist longer with automatic refresh
3. **Reliable Login Redirects**: Login and signup now use page reload for more reliable navigation
4. **Better Error Handling**: Improved error handling for expired tokens and authentication failures

### Configuration

The Supabase client is configured with:
- `autoRefreshToken: true` - Automatic token refresh
- `persistSession: true` - Session persistence
- `flowType: 'pkce'` - Enhanced security
- Periodic refresh every 10 minutes

### Troubleshooting

If you experience authentication issues:

1. **Token Expiration**: Tokens are automatically refreshed, but if issues persist, try logging out and back in
2. **Login Redirect**: If login doesn't redirect properly, the page will reload automatically
3. **Session Persistence**: Sessions are stored in localStorage and automatically restored

For more information, see the authentication files:
- `src/lib/supabase.ts` - Supabase client configuration
- `src/contexts/AuthContext.tsx` - Authentication context
- `src/lib/auth-server.ts` - Server-side authentication

---

*This project will be built incrementally, with each phase building upon the previous one to ensure a robust and user-friendly application.*