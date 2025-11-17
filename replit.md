# PatentHunt.AI

## Overview
PatentHunt.AI is AI Venture Holdings' proprietary, controlled, and private marketplace for innovation validation and commercialization. It facilitates internal innovation generation, expert validation, IP filing, and the commercialization of bundled IP portfolios to corporations and institutional investors. The platform strictly controls user access for internal teams, approved experts, and investors, and is not an open marketplace.

## User Preferences
Preferred communication style: Simple, everyday language.
Performance priority: Speed and responsiveness are key user concerns.

## System Architecture

### UI/UX Decisions
The frontend uses React 18, TypeScript, Tailwind CSS with Radix UI, and shadcn/ui components, featuring a card-based layout, professional color palette with semantic coding, and responsive design. Performance is optimized with `useMemo` and `useCallback`. Key UI elements include batch job tracking, sorting controls, industry dropdowns, and visually superior job board/application pages with gradient styling and professional badges.

### Technical Implementations
- **World-Class Marketing Homepage**: A production-ready expert recruitment landing page at `/` focused on "innovation validation" and "consulting opportunities," built with Framer Motion, TanStack Query, and responsive design. Expert hourly rates set to realistic market rates: $25-75/hr range based on complexity and industry.
- **AI Chat Assistant**: A global, floating chat powered by OpenAI GPT-5 for real-time patent, USPTO, and IP strategy assistance.
- **Industry Summary Download**: Authenticated users can download comprehensive PDF reports of patent ideas within industries via `jsPDF`. Enhanced PDF generation includes proper spacing (80mm required space per entry, 0.42 line height multiplier), complete patent information (full solution, market opportunity, ROI, differentiators, development estimates, next steps), and 5-score display (Novelty, Defensibility, Speed to Claim, Market Value, Composite). Users can choose to download all patents or select a specific number (Top 10, Top 20, Top 50) via a dropdown selector next to the download button. The API validates the count parameter (1-1000) and returns 400 for invalid values. PDF titles reflect the subset selection (e.g., "Top 10 Patent Opportunities of 45 Total Ideas").
- **Expert Feedback System**: Allows subject matter experts to review and rate patent ideas, with an admin panel for management.
- **USPTO Document Generation**: Generates USPTO-compliant provisional patent application packages as ZIP files containing PDFs and Google Apps Scripts.
- **CSV Bulk Import**: Supports batch import of innovation ideas with 4 columns (Industry, Subdomain, Problem, Patentable Solution?), auto-detecting delimiters and column names.
- **Batch Job Cancellation System**: Production-ready cancellation feature for active batch jobs with three-layer race condition prevention and a frontend cancel button.
- **Expert Job Board System**: Automatically generates expert recruitment listings for patent ideas, classifying patents by industry, assessing complexity, and calculating pay rates ($25-75/hr based on complexity). Includes a public job board, detailed job/application pages, and an admin dashboard.
- **Expert Profile System**: Comprehensive system for experts to manage profiles, track earnings, and referrals, secured with session-based authentication.
- **Inventor Profile Management**: Supports multiple inventor profiles for USPTO document generation, with a profile selector modal.
- **Reusable Pitch Deck Template**: Professional presentation system with keyboard navigation, fullscreen support, and reusable slide components for investor presentations.
- **Patent Lifecycle Workflow**: Patents progress through a comprehensive pipeline: Cold (new idea) → Warm (assigned/reviewing) → Hot (validated) → Won (filed with USPTO) + Rejected. StatusBadge component uses thermometer-themed icons (Snowflake→ThermometerSun→Flame→Trophy) with color-coded stages. WorkflowPipeline component provides visual stage indicators with patent counts per stage. Status updates are managed via a dedicated mutation with validation. When a patent is assigned to an expert, the status automatically changes to "Warm" (in review), tracking assigned expert name, assignment date, and estimated completion date.

### System Design Choices
The backend is built with Node.js and Express, using TypeScript and ESM modules, providing RESTful APIs. Business logic is abstracted for AI integration, and request validation uses Zod schemas. Data is stored in a PostgreSQL Database via Neon serverless, managed with Drizzle ORM, with a schema optimized for performance. Authentication is token-based for admins and session-based for experts using `connect-pg-simple`. Server startup is optimized for health checks, listening on port 5000 before expensive operations.

**Database Connection**: The application uses `process.env.DATABASE_URL` directly for all environments. Replit automatically injects secrets as environment variables in both development and production deployments.

**Cloud Run Deployment Compatibility**: The Neon database client (`server/db.ts`) uses the `drizzle-orm/neon-http` adapter exclusively, providing HTTP/fetch-based connections that are fully compatible with Google Cloud Run and other serverless environments. This eliminates WebSocket dependencies and ensures reliable database connectivity in production. The connection uses `fetchOptions: { cache: 'no-store' }` for optimal performance.

**Health Check Endpoints**: Two health check endpoints are available for deployment monitoring:
- `/healthz` - Dedicated health check endpoint that ALWAYS returns 200 immediately (recommended for Cloud Run)
- `/` - Root endpoint with intelligent routing: returns health check for monitoring systems, falls back to static serving for browsers

Server binds to `0.0.0.0` on the PORT environment variable and responds to health checks before running expensive initialization operations, ensuring Cloud Run deployment success.

### Security & IP Protection
All innovations are owned by AI Venture Holdings. Public-facing areas avoid "patent" terminology, using "innovation validation" instead. Expert job descriptions are confidential and do not reveal technical solutions. Access is controlled, requiring approval. All innovation data is private. The Job Board System ensures only one job posting per industry, consolidating patents. An admin endpoint allows regeneration of industry jobs.

## External Dependencies
- **OpenAI API**: For AI services (GPT-4-Turbo for generation, GPT-5 for chat assistant).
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