# PatentHunt.AI

## Overview
PatentHunt.AI is AI Venture Holdings' proprietary, controlled, and private marketplace for innovation validation and commercialization. It facilitates internal innovation generation, expert validation, IP filing, and the commercialization of bundled IP portfolios to corporations and institutional investors. The platform strictly controls user access for internal teams, approved experts, and investors, and is not an open marketplace.

## User Preferences
Preferred communication style: Simple, everyday language.
Performance priority: Speed and responsiveness are key user concerns.

## Credentials

### User Login (Regular App)
- **Email:** mike@mmivip.com
- **Password:** (stored in environment variables)
- **Role:** admin

### Admin Panel Login (/admin/login)
- **Username:** admin
- **Password:** (stored in environment variables)

## System Architecture

### UI/UX Decisions
The frontend uses React 18, TypeScript, Tailwind CSS with Radix UI, and shadcn/ui components, featuring a card-based layout, professional color palette with semantic coding, and responsive design. Performance is optimized with `useMemo` and `useCallback`. Key UI elements include batch job tracking, sorting controls, industry dropdowns, and visually superior job board/application pages with gradient styling and professional badges.

### Technical Implementations
- **World-Class Marketing Homepage**: A production-ready expert recruitment landing page at `/` focused on "innovation validation" and "consulting opportunities," built with Framer Motion, TanStack Query, and responsive design. Expert hourly rates set to realistic market rates: $25-75/hr range based on complexity and industry.
- **AI Chat Assistant**: A global, floating chat powered by OpenAI GPT-4o for real-time patent, USPTO, and IP strategy assistance.
- **Industry Summary Download**: Authenticated users can download comprehensive PDF reports of patent ideas within industries via `jsPDF`. Enhanced PDF generation includes proper spacing (80mm required space per entry, 0.42 line height multiplier), complete patent information (full solution, market opportunity, ROI, differentiators, development estimates, next steps), and 5-score display (Novelty, Defensibility, Speed to Claim, Market Value, Composite). Users can choose to download all patents or select a specific number (Top 10, Top 20, Top 50) via a dropdown selector next to the download button. The API validates the count parameter (1-1000) and returns 400 for invalid values. PDF titles reflect the subset selection (e.g., "Top 10 Patent Opportunities of 45 Total Ideas").
- **Expert Feedback System**: Allows subject matter experts to review and rate patent ideas, with an admin panel for management.
- **USPTO Document Generation**: Generates USPTO-compliant provisional patent application packages as ZIP files containing PDFs and Google Apps Scripts.
- **PatentHunt Analysis Report**: Comprehensive AI-generated patent application reports with 8 sections matching professional USPTO format: (1) ROI Analysis with criteria table and detectability analysis, (2) Prior Art Summary with 5+ references and novelty gaps, (3) Full USPTO Specification with 50+ paragraphs, (4) 20 Claims (3 independent), (5) Abstract, (6) Human Contribution Documentation, (7) Filing Checklist, (8) Filing Recommendations. Available via emerald-teal "Report" button on patent idea cards. API endpoint: GET `/api/patents/:patentId/ideas/:ideaId/patenthunt-report` returns markdown file download.
- **CSV Bulk Import with Configurable Ideas**: Supports batch import of innovation ideas with 4 columns (Industry, Subdomain, Problem, Patentable Solution?), auto-detecting delimiters and column names. **NEW:** Users can now configure the number of ideas per question (1-10) via a dropdown selector before processing the batch, instead of the fixed 5 ideas default.
- **Batch Job Cancellation System**: Production-ready cancellation feature for active batch jobs with three-layer race condition prevention and a frontend cancel button.
- **Expert Job Board System**: Automatically generates expert recruitment listings for patent ideas, classifying patents by industry, assessing complexity, and calculating pay rates ($25-75/hr based on complexity). Includes a public job board, detailed job/application pages, and an admin dashboard.
- **Expert Profile System**: Comprehensive system for experts to manage profiles, track earnings, and referrals, secured with session-based authentication.
- **Inventor Profile Management**: Supports multiple inventor profiles for USPTO document generation, with a profile selector modal.
- **Reusable Pitch Deck Template**: Professional presentation system with keyboard navigation, fullscreen support, and reusable slide components for investor presentations.
- **Patent Lifecycle Workflow**: Patents progress through a comprehensive pipeline: Cold (new idea) → Warm (assigned/reviewing) → Hot (validated) → Won (filed with USPTO) + Rejected. StatusBadge component uses thermometer-themed icons (Snowflake→ThermometerSun→Flame→Trophy) with color-coded stages. WorkflowPipeline component provides visual stage indicators with patent counts per stage. Status updates are managed via a dedicated mutation with validation. When a patent is assigned to an expert, the status automatically changes to "Warm" (in review), tracking assigned expert name, assignment date, and estimated completion date.
- **Prior Art Search**: AI-powered prior art analysis using GPT-4o. Search button on each patent idea triggers comprehensive analysis returning: summary, similar patents, patentability assessment (1-100 score), and recommendations. Results are stored in the patent idea and displayed in an expandable section.
- **Industry-Level Idea Aggregation**: Dashboard displays complete industry rollups (e.g., Healthcare with 100+ ideas grouped together, not broken into chunks).
- **Patent Draft System (Admin Only)**: Full patent application draft generation and editing before USPTO document submission. Admins can click "Draft" on any patent idea to generate a comprehensive draft via AI streaming, then edit and save the draft. Drafts are stored in the patent idea and can be regenerated. API endpoints are admin-protected. Components: PatentDraftModal with SSE streaming display.
- **Isolated AI Chat Sessions**: Each patent idea has its own separate AI chat thread. Chat history is scoped per idea ID and persists across sessions. Located in PatentChatModal component.

### System Design Choices
The backend is built with Node.js and Express, using TypeScript and ESM modules, providing RESTful APIs. Business logic is abstracted for AI integration, and request validation uses Zod schemas. Data is stored in a PostgreSQL Database via Neon serverless, managed with Drizzle ORM, with a schema optimized for performance. Authentication is token-based for admins and session-based for experts using `connect-pg-simple`. Server startup is optimized for health checks, listening on port 5000 before expensive operations.

**Database Connection**: The application uses `process.env.DATABASE_URL` directly for all environments. Replit automatically injects secrets as environment variables in both development and production deployments.

**Cloud Run Deployment Compatibility**: The server startup sequence is optimized for Cloud Run:
1. Health check endpoints (`/healthz` and `/`) are registered first and respond immediately
2. All API routes are registered synchronously BEFORE the server starts listening
3. Server starts accepting connections only after routes are ready
4. Expensive operations (database initialization, seeding, batch job recovery) run in background via `setImmediate()` after server is listening
5. `process.stdin.resume()` and heartbeat interval keep the process alive

The Neon database client (`server/db.ts`) uses the `drizzle-orm/neon-http` adapter exclusively, providing HTTP/fetch-based connections that are fully compatible with Google Cloud Run and other serverless environments. This eliminates WebSocket dependencies and ensures reliable database connectivity in production. The connection uses `fetchOptions: { cache: 'no-store' }` for optimal performance.

**Health Check Endpoints**: Two health check endpoints are available for deployment monitoring:
- `/healthz` - Dedicated health check endpoint that ALWAYS returns 200 immediately (recommended for Cloud Run)
- `/` - Root endpoint with intelligent routing: returns health check for monitoring systems, falls back to static serving for browsers

Server binds to `0.0.0.0` on the PORT environment variable and responds to health checks before running expensive initialization operations, ensuring Cloud Run deployment success.

### Security & IP Protection
All innovations are owned by AI Venture Holdings. Public-facing areas avoid "patent" terminology, using "innovation validation" instead. Expert job descriptions are confidential and do not reveal technical solutions. Access is controlled, requiring approval. All innovation data is private. The Job Board System ensures only one job posting per industry, consolidating patents. An admin endpoint allows regeneration of industry jobs.

## Recent Changes (January 2026)

### PatentHunt System Prompt v1.0 Integration
- **Centralized USPTO-compliant patent drafting prompt**: `server/prompts/patent-drafting-prompt.ts`
- **Updated ROI scoring weights (v2.1)**: Detectability 20%, Novelty 15%, Market Size 13%, Defensibility 12%, Monetization 12%, Speed 10%, Dev Cost 9%, Filing Cost 9%
- **New Detectability Scale (0-100)**: Replaces legacy 1-10 scale with categorical system:
  - PUBLIC (90-100): Visible in public products, APIs, websites
  - ACCESSIBLE (70-89): Detectable via teardown, reverse engineering
  - TECHNICAL (50-69): Requires specialized analysis, expert witness
  - INTERNAL (30-49): Requires access to internal systems
  - HIDDEN (0-29): Undetectable without discovery/admission
- **Filing Decision Matrix**: PRIORITY_FILING (80+), STANDARD_FILING (70-79), HOLD (60-69), ARCHIVE (<60)
- **Legacy compatibility**: ROI scoring engine handles both old 1-10 and new 0-100 detectability scales automatically

### AI Detectability Score Migration (Legacy)
- Original "Detectability" score (1-10) measuring how easily patent infringement can be detected
- Migration script: `server/migrations/ai-detectability-migration.ts` retrofits all existing patent ideas
- Score displayed in Dashboard accordion, Patent Ideas modal, and Full Details dialog
- Color coding updated for new scale: green (>=70 easy to detect), orange (50-69 moderate), red (<50 hard to detect)
- Industry-based adjustments applied (e.g., Consumer Electronics +20, Software -5, Finance -15 on 0-100 scale)

### Configurable Ideas Per Query
- Users can now select 1-10 ideas per question in both single generation and CSV bulk import
- Updated schema validation to allow numIdeas from 1-10 (was 1-5)
- CSV import shows total ideas count in submit button (e.g., "Process 6 Queries (30 ideas total)")

### Cloud Run Deployment Fix
- Refactored server startup to register routes BEFORE listening (eliminates 503 errors)
- Health checks pass immediately since all routes exist before accepting connections
- Background tasks (DB init, seeding) run after server is ready

### Prior Art Search Authorization Fix
- Admin users can now search prior art on ANY patent, not just their own
- Session now stores user role during login (`req.session.role`)
- Authorization check uses both `isAdmin` flag AND `role` field for reliability
- Added null-checking for claims object with proper fallback values

## External Dependencies
- **OpenAI API**: For AI services (GPT-4o for generation and chat assistant).
- **Neon Serverless PostgreSQL**: Primary database service.
- **jsPDF**: Client-side PDF generation.
- **Framer Motion**: Animation library.
- **date-fns**: Date formatting and manipulation.
- **nanoid**: Unique identifier generation.
- **lucide-react**: Icon library.
- **Vite**: Build tool and development server.
- **esbuild**: Production server-side bundling.
- **TypeScript**: Type safety.
- **Tailwind CSS**: Styling framework.
- **connect-pg-simple**: PostgreSQL-backed session storage.

## Required Secrets
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - OpenAI API base URL

## Database Schema (12+ tables)
- `users` - User accounts with roles (visitor/inventor/expert/investor/admin)
- `patents` - Generated patent ideas with status workflow (cold→warm→hot→won/rejected)
- `batch_jobs` - Batch processing job tracking
- `job_postings` - Expert recruitment listings by industry
- `industries` - 20 industry categories
- `inventor_profiles` - USPTO inventor information
- `feedback` - Expert feedback on patents
- And more...
