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
- **World-Class Marketing Homepage**: A production-ready expert recruitment landing page at `/` focused on "innovation validation" and "consulting opportunities," built with Framer Motion, TanStack Query, and responsive design.
- **AI Chat Assistant**: A global, floating chat powered by OpenAI GPT-5 for real-time patent, USPTO, and IP strategy assistance.
- **Industry Summary Download**: Authenticated users can download comprehensive PDF reports of patent ideas within industries via `jsPDF`.
- **Expert Feedback System**: Allows subject matter experts to review and rate patent ideas, with an admin panel for management.
- **USPTO Document Generation**: Generates USPTO-compliant provisional patent application packages as ZIP files containing PDFs and Google Apps Scripts.
- **CSV Bulk Import**: Supports batch import of innovation ideas with 4 columns (Industry, Subdomain, Problem, Patentable Solution?), auto-detecting delimiters and column names.
- **Batch Job Cancellation System**: Production-ready cancellation feature for active batch jobs with three-layer race condition prevention and a frontend cancel button.
- **Expert Job Board System**: Automatically generates expert recruitment listings for patent ideas, classifying patents by industry, assessing complexity, and calculating pay rates ($50-$150/hr). Includes a public job board, detailed job/application pages, and an admin dashboard.
- **Expert Profile System**: Comprehensive system for experts to manage profiles, track earnings, and referrals, secured with session-based authentication.
- **Inventor Profile Management**: Supports multiple inventor profiles for USPTO document generation, with a profile selector modal.
- **Reusable Pitch Deck Template**: Professional presentation system with keyboard navigation, fullscreen support, and reusable slide components for investor presentations.
- **Patent Status Workflow**: Patents include a `reviewStatus` field (open → assigned → in_review → validated/rejected) with an admin assignment modal, status badges, and an expert review dashboard.

### System Design Choices
The backend is built with Node.js and Express, using TypeScript and ESM modules, providing RESTful APIs. Business logic is abstracted for AI integration, and request validation uses Zod schemas. Data is stored in a PostgreSQL Database via Neon serverless, managed with Drizzle ORM, with a schema optimized for performance. Authentication is token-based for admins and session-based for experts using `connect-pg-simple`. Server startup is optimized for health checks, listening on port 5000 before expensive operations.

**Database Connection**: The application uses a unified database URL helper (`server/db-url.ts`) that supports both development and production environments. In development, it reads `DATABASE_URL` from environment variables. In production (deployed apps), it automatically reads from `/tmp/replitdb` file as per Replit's deployment architecture, ensuring seamless database connectivity across environments.

**Cloud Run Deployment Compatibility**: The Neon database client (`server/db.ts`) is configured for Google Cloud Run serverless environment compatibility. In production, it uses HTTP/fetch-based connections with `fetchConnectionCache`, `useSecureWebSocket`, and disables `pipelineConnect` to avoid WebSocket issues in Cloud Run. SSL is enabled with `rejectUnauthorized: false` for Neon connections. Development mode uses WebSocket connections for optimal performance.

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