# patenthunt.ai

## Overview

An AI-powered patent discovery tool that transforms industry problems into comprehensive, defensible patent concepts. Users input their industry, subdomain, and problem description, and the system generates 5 detailed patent ideas complete with claims, patentability scores, prior art analysis, risk assessment, and implementation roadmap. Built as a full-stack web application designed for rapid patent concept validation and IP strategy development.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack**
- **React 18** with TypeScript for type-safe component development
- **Wouter** for lightweight client-side routing (Home page and Dashboard)
- **TanStack Query (React Query)** for server state management and API caching
- **React Hook Form** with Zod validation for type-safe form handling
- **Tailwind CSS** for utility-first styling with custom design system

**UI Component System**
- **Radix UI** primitives for accessible, unstyled component foundation
- **shadcn/ui** component library with custom "new-york" theme
- Comprehensive component library including forms, dialogs, cards, toasts, and navigation
- Custom design tokens based on HSL color system with CSS variables for theming

**Design Philosophy**
- Card-based layout inspired by ProductHunt and Figma
- Professional color palette: Primary Blue (#2563EB), Success Green (#10B981), Accent Gold (#F59E0B)
- Semantic color coding for patent scores (green for high novelty ≥7/10, yellow for medium, red for low)
- Inter font for UI, SF Pro Display for headings
- Responsive spacing system using Tailwind's 4px-based scale

**State Management Strategy**
- Server state handled by TanStack Query with infinite stale time (queries don't auto-refetch)
- Form state managed by React Hook Form with Zod schema validation
- No global state management - component-level state with React hooks
- Toast notifications for user feedback via custom useToast hook

**Key Pages & Components**
- **Home Page**: Patent generation form and results display with three states (empty, loading, results)
- **Dashboard**: Saved patents listing with metadata
- **PatentCard**: Expandable card showing patent details with visual score indicators and USPTO generation button
- **InventorProfileModal**: One-time form for collecting inventor information (name, address, entity status)
- **LoadingState**: Multi-step animation showing AI processing stages
- **EmptyState**: Initial state with call-to-action
- **AIChatAssistant**: Floating chat widget for patent questions and USPTO guidance

### AI Chat Assistant

**Feature Overview**
A floating chat interface powered by OpenAI GPT-5 that provides instant help with patent questions, USPTO processes, and application guidance. Available on all pages via a persistent floating button.

**Capabilities**
- Patent concepts and terminology explanation
- USPTO filing procedures and requirements
- Application feature guidance
- Patent evaluation metrics interpretation (novelty, defensibility, market value, ROI)
- Next steps for pursuing patent protection
- General patent strategy and IP advice

**UI Components**
- Floating button: Bottom-right corner, round blue button with message icon
- Chat panel: 400px × 600px card with conversation history
- Message display: User messages (blue, right-aligned), AI messages (gray, left-aligned)
- Input controls: Text field with send button, Enter key shortcut

**Implementation**
- `client/src/components/AIChatAssistant.tsx`: React component with state management
- `POST /api/chat`: Backend endpoint accepting message history
- `server/openai.ts::chatWithAssistant()`: AI integration with patent-specific system prompt
- Integrated globally in `App.tsx` for availability across all routes

### Expert Feedback System

**Feature Overview**
Allows subject matter experts to review patent ideas and provide viability assessments. Experts can submit detailed feedback with ratings, and administrators can review and manage all submitted feedback through a dedicated admin panel.

**Feedback Submission**
- **FeedbackModal**: Modal dialog for submitting expert feedback on patent ideas
- Available on PatentView page via "Expert Feedback" button on each patent idea card
- Collects: Submitter name, email, viability rating (viable/not-viable/needs-modification), detailed feedback text
- Available to all users including shared patent viewers (no authentication required)

**Admin Review Panel**
- **FeedbackAdmin** page at `/admin/feedback` for reviewing all submitted feedback
- Status filtering: All, Pending, Reviewed, Resolved
- Visual indicators: Viability badges (green/red/yellow), Status badges (blue/purple/gray)
- One-click status updates to mark feedback as reviewed
- Full audit trail with submission and review timestamps

**Workflow**
1. Expert views a patent idea (via direct link or shared token)
2. Clicks "Expert Feedback" button on patent idea card
3. Fills out feedback form with viability assessment and detailed comments
4. Submits feedback (stored with timestamps)
5. Admin navigates to `/admin/feedback` to review submissions
6. Admin filters by status, reads feedback, marks as reviewed
7. Status updates trigger UI refresh with updated badges

**Implementation**
- `client/src/components/FeedbackModal.tsx`: Feedback submission form component
- `client/src/pages/FeedbackAdmin.tsx`: Admin review page with filtering and status management
- `POST /api/feedback`: Submit new feedback endpoint
- `GET /api/feedback`: Retrieve all feedback (admin)
- `PATCH /api/feedback/:id`: Update feedback status
- `shared/schema.ts`: Feedback table with viability/status enums
- `server/storage.ts`: Feedback CRUD operations

### USPTO Document Generation

**Feature Overview**
Generates complete USPTO-compliant provisional patent application packages from saved patent ideas. Each package includes 6 PDFs packaged as a downloadable ZIP file.

**Document Suite**
1. **Cover Sheet (SB-16)**: Standard USPTO form with application metadata and entity status
2. **Application Data Sheet (ADS)**: Applicant information, correspondence details, and entity status declaration
3. **Specification**: Full patent document including Background, Summary, Detailed Description, Claims (method/device/system), Abstract
4. **Drawings**: 10 AI-generated figure descriptions with proper USPTO formatting
5. **Declaration**: Inventor oath/declaration with signature blocks
6. **Combined Packet**: All documents merged into single PDF for easy filing

**Entity Status Handling**
- Three options: Micro Entity, Small Entity, Individual Inventor
- All three qualify for small entity reduced fees (per USPTO rules)
- Consistent labeling across all documents: "Claims small entity status: Yes"
- Form labels clearly indicate "(reduced fees)" or "(lowest fees)"

**Multi-Profile Inventor System**
- Supports multiple inventor profiles per user (e.g., "Personal", "Business LLC", "Research")
- Each profile has a unique name, inventor details, and entity status
- One profile can be set as the default (marked with star icon)
- Profiles can be created, selected, deleted, and set as default
- Dropdown selection shows all saved profiles with "Create New Profile" option

**Workflow**
1. User clicks "Generate USPTO Docs" button on saved patent card
2. InventorProfileModal opens with dropdown of saved profiles
3. User selects existing profile OR clicks "Create New Profile"
4. If creating new: User enters profile name, inventor information, and entity status
5. If using existing: Modal shows profile details (read-only)
6. User clicks "Use This Profile" or "Create Profile"
7. Profile ID is passed to USPTO generation endpoint
8. AI generates USPTO-formatted content from patent idea
9. 6 PDFs created and packaged into ZIP file
10. ZIP automatically downloads to user's device

**Implementation**
- `server/uspto-pdf.ts`: PDF generation using jsPDF
- `server/openai.ts`: AI content formatting for USPTO compliance
- `server/routes.ts`: API endpoints for profile CRUD and USPTO document generation
- `client/src/components/InventorProfileModal.tsx`: Profile selection and creation UI
- `server/storage.ts`: Multi-profile CRUD operations (list, get, create, delete, setDefault)

### Backend Architecture

**Server Framework**
- **Node.js** with **Express** for HTTP server
- **TypeScript** throughout for type safety
- ESM modules (not CommonJS)
- Vite dev server integration for development hot-reload

**API Design**
- RESTful endpoints under `/api` prefix
- `POST /api/generate` - Generates patent ideas from user input
- `GET /api/patents` - Retrieves all saved patents
- `GET /api/patents/:id` - Retrieves single patent by ID
- `GET /api/inventor-profiles` - Retrieves all inventor profiles for user
- `GET /api/inventor-profiles/default` - Retrieves default inventor profile
- `GET /api/inventor-profiles/:id` - Retrieves specific inventor profile
- `POST /api/inventor-profiles` - Creates new inventor profile
- `PATCH /api/inventor-profiles/:id` - Updates inventor profile
- `DELETE /api/inventor-profiles/:id` - Deletes inventor profile
- `POST /api/inventor-profiles/:id/set-default` - Sets profile as default
- `POST /api/patents/:patentId/ideas/:ideaId/generate-uspto` - Generates USPTO provisional patent application documents (requires profileId in body)
- `POST /api/feedback` - Submit new expert feedback on patent idea
- `GET /api/feedback` - Retrieve all feedback submissions (admin)
- `GET /api/feedback/:patentId/:ideaId` - Get feedback for specific patent idea
- `PATCH /api/feedback/:id` - Update feedback status (mark as reviewed)
- JSON request/response format with Zod schema validation

**Business Logic**
- AI integration abstracted into `openai.ts` module
- Request validation using shared Zod schemas from `@shared/schema`
- UUID generation for unique patent identifiers
- Error handling with try-catch and appropriate HTTP status codes

**Development Features**
- Request logging middleware with duration tracking
- Replit-specific plugins for error overlay and dev tooling
- Custom Vite integration for SSR-like rendering in development

### Data Storage

**Current Implementation**
- **PostgreSQL Database** via Neon serverless with Drizzle ORM
- Automatic initialization creates "default-user" on startup for PasswordGate mode
- Patent storage with full metadata and relationships
- Inventor profile storage for USPTO document generation
- Patent sorting by generation timestamp (newest first)

**Database Schema (Drizzle ORM)**
- **users**: id, username, password (default-user created automatically for FK constraints)
- **inventor_profiles**: Stores multiple inventor profiles per user with profileName, isDefault flag
- **patents**: Patent records with industry, subdomain, problem, ideas JSON
- **feedback**: Expert feedback on patent ideas (submitter info, viability, status, timestamps)
- **batch_jobs**: Tracks background batch patent generation jobs
- **sessions**: Express session storage for future auth features
- Configured for Neon serverless PostgreSQL (DATABASE_URL)

**Data Models**
- **User**: id, username, password (default-user exists for PasswordGate mode)
- **InventorProfile**: id, userId, profileName, inventorName, residence, correspondenceAddress, email, phone, entityStatus, isDefault, createdAt, updatedAt
- **SavedPatent**: id, userId, generatedAt, industry, subdomain, problem, numIdeas, ideas JSON
- **PatentIdea**: title, problem, solution, claims (method/device/system), scores (novelty, defensibility, market value), risks, next steps, ROI
- **PatentGenerationRequest**: industry, subdomain, problem, numIdeas (1-5)
- **BatchJob**: id, userId, name, status, totalJobs, completedJobs, queries JSON
- **Feedback**: id, patentId, ideaId, submitterName, submitterEmail, viability, feedbackText, status, createdAt, reviewedAt, adminNotes

**Schema Validation**
- Shared Zod schemas in `@shared/schema.ts` for type-safe data flow
- Drizzle-Zod integration for database schema validation
- Client and server share identical type definitions

### External Dependencies

**AI Service**
- **OpenAI API** via Replit's AI Integrations service
- Uses GPT-4-Turbo model for optimal performance and reliability
- Configured with environment variables (AI_INTEGRATIONS_OPENAI_API_KEY, AI_INTEGRATIONS_OPENAI_BASE_URL)
- Structured prompt engineering for consistent patent idea generation
- Returns JSON-formatted patent concepts with detailed scores and analysis

**Database Service**
- **Neon Serverless PostgreSQL** (configured but not actively used)
- Connection via `@neondatabase/serverless` driver
- Drizzle ORM for type-safe database queries
- Migration system with `drizzle-kit` for schema management

**Third-Party Libraries**
- **jsPDF**: Client-side PDF generation for patent idea exports
- **date-fns**: Date formatting and manipulation
- **nanoid**: Compact unique ID generation
- **lucide-react**: Icon library for consistent visual elements

**Build & Development Tools**
- **Vite**: Build tool and dev server with React plugin
- **esbuild**: Server-side bundling for production
- **TypeScript**: Type checking across entire stack
- **Tailwind CSS**: Utility-first CSS with PostCSS compilation

**Authentication Infrastructure** (Prepared but not implemented)
- Express session management with `connect-pg-simple`
- PostgreSQL session store configuration
- User authentication schema ready in database