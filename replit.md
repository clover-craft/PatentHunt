# Patent Idea Generator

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
- **PatentCard**: Expandable card showing patent details with visual score indicators
- **LoadingState**: Multi-step animation showing AI processing stages
- **EmptyState**: Initial state with call-to-action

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
- **In-Memory Storage** (`MemStorage` class) for development/demo
- Stores users and patents in JavaScript Maps
- Patent sorting by generation timestamp (newest first)

**Database Schema (Drizzle ORM)**
- PostgreSQL-compatible schema defined but not actively used
- Tables: `users` (id, username, password), ready for authentication
- Patent data structure: SavedPatent with nested ideas array
- Configured for Neon serverless PostgreSQL (DATABASE_URL)

**Data Models**
- **User**: id, username, password (authentication ready)
- **SavedPatent**: id, generatedAt timestamp, request metadata, ideas array
- **PatentIdea**: title, problem, solution, claims (method/device/system), scores (novelty, defensibility, market value), risks, next steps, ROI
- **PatentGenerationRequest**: industry, subdomain, problem, numIdeas (1-5)

**Schema Validation**
- Shared Zod schemas in `@shared/schema.ts` for type-safe data flow
- Drizzle-Zod integration for database schema validation
- Client and server share identical type definitions

### External Dependencies

**AI Service**
- **OpenAI API** via Replit's AI Integrations service
- Uses GPT-5 model (latest as of August 2025)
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