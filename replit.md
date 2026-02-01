# PatentHunt.AI

## Overview
PatentHunt.AI is AI Venture Holdings' private marketplace for innovation validation and commercialization. It facilitates internal innovation generation, expert validation, IP filing, and the commercialization of bundled IP portfolios to corporations and institutional investors. The platform strictly controls user access for internal teams, approved experts, and investors.

## User Preferences
Preferred communication style: Simple, everyday language.
Performance priority: Speed and responsiveness are key user concerns.

## System Architecture

### UI/UX Decisions
The frontend uses React 18, TypeScript, Tailwind CSS with Radix UI, and shadcn/ui components. It features a card-based layout, a professional color palette, and a responsive design. Performance is optimized with `useMemo` and `useCallback`. Key UI elements include batch job tracking, sorting controls, industry dropdowns, and visually enhanced job board/application pages.

### Technical Implementations
- **Marketing Homepage**: A production-ready expert recruitment landing page at `/` focused on "innovation validation" and "consulting opportunities," built with Framer Motion and TanStack Query.
- **AI Chat Assistant**: A global, floating chat powered by OpenAI GPT-4o for real-time patent, USPTO, and IP strategy assistance.
- **Industry Summary Download**: Authenticated users can download comprehensive PDF reports of patent ideas within industries via `jsPDF`. PDFs include complete patent information and a 5-score display (Novelty, Defensibility, Speed to Claim, Market Value, Composite). Users can select a specific number of patents to download (Top 10, Top 20, Top 50).
- **Expert Feedback System**: Allows subject matter experts to review and rate patent ideas, with an admin panel for management.
- **USPTO Document Generation**: Generates USPTO-compliant provisional patent application packages as ZIP files containing PDFs and Google Apps Scripts.
- **PatentHunt Analysis Report**: Comprehensive AI-generated patent application reports with 8 sections matching professional USPTO format, including ROI Analysis, Prior Art Summary, USPTO Specification, Claims, Abstract, Human Contribution Documentation, Filing Checklist, and Filing Recommendations.
- **CSV Bulk Import with Configurable Ideas**: Supports batch import of innovation ideas with 4 columns, auto-detecting delimiters and column names. Users can configure the number of ideas per question (1-10).
- **Batch Job Cancellation System**: Production-ready cancellation feature for active batch jobs with three-layer race condition prevention and a frontend cancel button.
- **Expert Job Board System**: Automatically generates expert recruitment listings for patent ideas, classifying patents by industry, assessing complexity, and calculating pay rates. Includes a public job board, detailed job/application pages, and an admin dashboard.
- **Expert Profile System**: Comprehensive system for experts to manage profiles, track earnings, and referrals, secured with session-based authentication.
- **Inventor Profile Management**: Supports multiple inventor profiles for USPTO document generation, with a profile selector modal.
- **Reusable Pitch Deck Template**: Professional presentation system with keyboard navigation, fullscreen support, and reusable slide components for investor presentations.
- **Patent Lifecycle Workflow**: Patents progress through statuses: Cold → Warm → Hot → Won + Rejected. Status updates are managed via a dedicated mutation with validation. When a patent is assigned to an expert, the status automatically changes to "Warm".
- **Prior Art Search**: AI-powered prior art analysis using GPT-4o. Search results include a summary, similar patents, patentability assessment, and recommendations.
- **Industry-Level Idea Aggregation**: Dashboard displays complete industry rollups (e.g., Healthcare with 100+ ideas grouped together).
- **Patent Draft System (Admin Only)**: Full patent application draft generation and editing before USPTO document submission. Admins can generate, edit, and save comprehensive AI-streamed drafts.
- **Isolated AI Chat Sessions**: Each patent idea has its own separate, persistent AI chat thread.
- **Expert Review Portal (Human-in-Loop Workflow)**: A password-protected portal for experts to review patents, update status, add comments, and request information. Admins manage and approve expert requests, and control the sharing of AI-generated responses.
- **Deep Research (Gemini-Powered)**: Comprehensive AI-generated research reports for patent ideas using Google Gemini 2.5 Flash. Includes executive summary, market analysis, competitive landscape, technical feasibility, IP strategy, implementation roadmap, risk assessment, and AI-generated next steps with priority levels. Users can trigger deep research from the Dashboard's "Deep Dive Research" button or from the "Research" tab on the patent detail page. Next steps are interactive checkboxes that persist completion status.
- **Automatic Solution Elaboration (Perplexity-Powered)**: Every generated patent idea automatically receives a comprehensive solution elaboration via Perplexity AI. The elaboration includes methodology, clinical context, Phase 1 timeline, and detailed analysis. This runs in the background after patent generation, so users see the expanded solution details by default without manual triggering.

### System Design Choices
The backend is built with Node.js and Express, using TypeScript and ESM modules, providing RESTful APIs. Business logic is abstracted for AI integration, and request validation uses Zod schemas. Data is stored in a PostgreSQL Database via Neon serverless, managed with Drizzle ORM. Authentication is token-based for admins and session-based for experts using `connect-pg-simple`. Server startup is optimized for Cloud Run deployment, with health checks (`/healthz`, `/`) responding immediately and expensive operations running in the background. The Neon database client uses the `drizzle-orm/neon-http` adapter for serverless compatibility.

### Security & IP Protection
All innovations are owned by AI Venture Holdings. Public-facing areas use "innovation validation" instead of "patent" terminology. Expert job descriptions are confidential. Access is controlled and requires approval. All innovation data is private. The Job Board System ensures only one job posting per industry.

## External Dependencies
- **OpenAI API**: For AI services (GPT-4o).
- **Google Gemini API**: For deep research analysis (Gemini 2.5 Flash via Replit AI Integrations).
- **Perplexity API**: For automatic solution elaboration with clinical context and Phase 1 timelines (sonar model).
- **Neon Serverless PostgreSQL**: Primary database.
- **jsPDF**: Client-side PDF generation.
- **Framer Motion**: Animation library.
- **date-fns**: Date formatting.
- **nanoid**: Unique identifier generation.
- **lucide-react**: Icon library.
- **Vite**: Build tool.
- **esbuild**: Production server-side bundling.
- **TypeScript**: Type safety.
- **Tailwind CSS**: Styling framework.
- **connect-pg-simple**: PostgreSQL-backed session storage.