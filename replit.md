# patenthunt.ai

## Overview

PatenHunt.ai is an AI-powered tool that transforms industry problems into comprehensive, defensible patent concepts. It generates detailed patent ideas, including claims, patentability scores, prior art analysis, risk assessments, and implementation roadmaps. The platform facilitates rapid patent concept validation and strategic IP development, enabling users to quickly assess and manage their intellectual property portfolio. It also features an expert recruitment marketplace to connect patent ideas with subject matter experts for validation and refinement.

## User Preferences

Preferred communication style: Simple, everyday language.
Performance priority: Speed and responsiveness are key user concerns.
Authentication password: AIVHPATENT2025

## System Architecture

### Frontend

The frontend is built with React 18, TypeScript, Wouter for routing, TanStack Query for server state, and React Hook Form with Zod for form management. Styling uses Tailwind CSS with Radix UI primitives and shadcn/ui components, following a card-based layout. The UI features a professional color palette, semantic color coding for patent scores, and a responsive design. Performance optimizations include `useMemo` and `useCallback` for memoizing calculations on the Dashboard. Key features include batch job progress tracking, a "New" badge system, sorting controls, and an industry dropdown for patent creation.

### AI Chat Assistant

A globally accessible, floating chat interface powered by OpenAI GPT-5 provides real-time assistance on patent questions, USPTO processes, and IP strategy.

### Industry Summary Download

Authenticated users can download comprehensive PDF reports summarizing patent ideas within specific industry categories. Reports include an executive summary, portfolio metrics, market analysis, top opportunities, and detailed patent cards, generated using `jsPDF`.

### Expert Feedback System

This system allows subject matter experts to review patent ideas and provide viability assessments. Feedback, including ratings and comments, is accessible to all users. An admin panel manages feedback review, filtering, and status updates.

### USPTO Document Generation

The system generates USPTO-compliant provisional patent application packages in two formats:
1.  **PDF Package**: A downloadable ZIP file containing 6 PDFs (Cover Sheet, Application Data Sheet, Specification, Drawings, Declaration, Combined Packet).
2.  **Google Apps Script**: A runnable script to create USPTO-compliant Google Docs.
It supports multi-profile inventors and robust error handling.

### Backend

The backend is developed with Node.js and Express using TypeScript and ESM modules, providing RESTful APIs for patent generation, retrieval, inventor profile management, USPTO document generation, and expert feedback/job handling. Business logic is abstracted for AI integration, and request validation uses shared Zod schemas. The server startup is optimized for fast deployment health checks, with a `/` health check endpoint. It includes graceful error handling for unhandled rejections and exceptions.

### Data Storage

The project uses a PostgreSQL Database via Neon serverless, managed with Drizzle ORM. It stores user information, inventor profiles, patent records, expert feedback, batch job tracking, and expert marketplace data. The schema includes comprehensive indexes for performance, particularly on frequently queried columns. Null-safety improvements are implemented for handling legacy data.

**PROMPT 1 Database Enhancements (Completed):**
-   **expert_profiles** table: Tracks verified subject matter experts with fields for email (unique), fullName, industries (integer array), verified status, rating (decimal 3,2), completedProjects count, and notificationPreferences (JSONB)
-   **referrals** table: Manages expert referral program with $750 bonus tracking, including referralCode (unique 50 char), status (pending/qualified/paid), and FK references to expertProfiles and expertApplications
-   **expert_applications** status enum expanded to include 'interview' state (submitted/reviewing/interview/accepted/rejected)
-   **job_postings** enhanced with estimatedHours field for project scoping
-   **industries** seeding updated to match PROMPT 1's exact 20 industries with correct pay ranges and keywords (applies to fresh installations)
-   Comprehensive indexes added on all frequently queried fields (email, referralCode, status, verified) for optimal query performance

### Expert Job Board System

This dynamic marketplace automatically generates expert recruitment listings when patent ideas are submitted, connecting patent submissions with subject matter experts.
Key features:
-   **Automatic Job Creation**: Classifies patents by industry, assesses complexity, calculates pay rates, and generates professional HTML job postings with unique IDs.
-   **Industry Classification**: Uses a keyword scoring algorithm to match patents to 20 pre-seeded industries.
-   **Complexity Assessment**: Analyzes patent features to determine complexity, required experience, and pay multipliers.
-   **Public Job Board (`/experts/opportunities`)**: Displays jobs in a responsive grid, with filters for industry and status, and sorting options for "Trending," "Newest," and "Most Pay."
-   **Job Detail & Application (`/experts/job/:id`)**: Provides full job postings and a comprehensive application form with Zod validation, preventing duplicate applications.
-   **Admin Dashboard (`/admin/jobs`)**: Allows authenticated administrators to manage job postings, review applications, and update statuses, with email notification placeholders.
-   **Social Proof & Engagement Tracking**: Includes view and applicant count tracking, with sorting options to highlight popular jobs.
-   **API Endpoints**: Public endpoints for viewing and applying to jobs, and admin endpoints for management.
-   **Automation Workflow**: Integrates with patent generation for background job creation, classification, and posting.
-   **Email Notifications**: Placeholder service for application confirmations and status updates.

**PROMPT 2 UI Enhancements (Completed):**
-   **Superior Job Board Redesign**: Completely redesigned `/experts/opportunities` with polished UI better than Mercor
-   **Sticky Top Navigation**: Logo with gradient Sparkles icon, centered search bar, "Refer & Earn" button with purple-to-blue gradient
-   **Enhanced Job Cards**: Purple/blue gradient styling, green gradient pay display with dollar icon, better information density, click-anywhere navigation
-   **Smart Filtering**: Trending (by engagement), Newest (by date), Most Pay - with gradient active states
-   **Elegant Pagination**: Numbered pages with smart ellipsis for long lists, 12 items per page
-   **Referral Modal**: $750 referral program UI with copy link, email share, and step-by-step how-it-works guide
-   **Responsive Design**: Adaptive grid (1 column mobile, 2 tablet, 3 desktop, 4 wide), mobile search bar
-   **Professional Polish**: Gradient accents, hover-elevate effects, smooth transitions, refined typography and spacing
-   **Note**: Current implementation uses client-side pagination (100-job limit for MVP); server-side pagination can be added as future enhancement

**PROMPT 3 Job Detail & Application Page (Completed):**
-   **Exceptional Two-Column Layout**: 60/40 split desktop (left: job details, right: sticky sidebar), stacks on mobile for responsive experience
-   **Superior Visual Design**: Purple-blue gradient styling throughout, green gradient pay cards, gradient header bars, professional badge system with icons
-   **Tabbed Interface**: Three tabs (Details, About, FAQ) with smooth transitions, accordion FAQ with 5 common questions
-   **Enhanced Content Sections**: Quick stats cards with icons, "Why This Opportunity Stands Out" highlights, referral callout ($750 bonus), social proof (views/applicants), application tips sidebar
-   **Comprehensive Application Form**: Multi-section form with clear groupings (Personal Info, Professional Background, Patent Experience), all fields properly labeled with placeholders and descriptions
-   **Robust Validation**: Client-side Zod validation with min lengths, email format checks, required field enforcement, numeric input handling for years of experience
-   **View Tracking System**: Dedicated POST /api/jobs/:id/view endpoint increments view count once per page visit, separate from GET to prevent duplicate counts
-   **Beautiful Success Flow**: Green gradient success card with large checkmark, clear messaging (48-72 hour response time), dual CTAs (Browse More / Return to Dashboard), sidebar status update
-   **Sticky Sidebar Features**: Green gradient pay card, contract details (Hourly, Remote, Posted date), estimated hours, "Start Application" CTA with gradient, activity metrics, application tips
-   **Mobile Responsive**: Two-column desktop layout stacks to single column on mobile, smooth scrolling to form, touch-friendly interactions
-   **Production Quality**: Exceeds Mercor design standard with superior gradients, better information hierarchy, smoother interactions, comprehensive validation, and polished UX

**PROMPT 4 Admin Dashboard (Completed):**
-   **Admin Authentication System**: Token-based authentication with dedicated login page at `/admin/login` (credentials: admin/patenthunt2025), localStorage token storage, and isAdmin middleware for protected routes
-   **Centralized Authorization**: Created `getAdminHeaders()` helper in queryClient.ts for consistent admin token management across all API requests (apiRequest, getQueryFn, custom queries)
-   **Dashboard Layout**: Professional sidebar navigation with sections (Overview, Jobs Management, Applications, Settings), top welcome bar with logout button, responsive design
-   **Summary Statistics**: Four stats cards displaying total jobs (open/closed), total applications, pending applications count, and recent activity metrics
-   **Jobs Management Table**: Comprehensive table with columns (ID, Title, Industry, Status, Applications Count, Posted Date, Actions), filtering by status/industry/date range, search functionality, and action buttons (View, Close/Reopen, Delete)
-   **Applications Management**: Modal interface displaying applications for selected job, table with applicant details (Name, Email, Years Experience, Submitted Date, Status), and action buttons (Accept, Interview, Reject) with confirmation dialogs
-   **Manual Job Creation**: Form modal for creating jobs without associated patents, supports all job fields (title, description, industry, pay range, estimated hours), validation with Zod schemas
-   **Status Management**: Update job status (open/closed), update application status (submitted/reviewing/interview/accepted/rejected) with email notification placeholders
-   **Job Deletion**: Cascading deletion of jobs and associated applications with confirmation dialog
-   **Backend API**: Six admin endpoints (POST /api/admin/login, GET /api/admin/jobs, GET /api/admin/applications, PUT /api/admin/applications/:id, PUT /api/admin/jobs/:id, POST /api/admin/jobs/manual, DELETE /api/admin/jobs/:id)
-   **Schema Enhancement**: Made patentId nullable in job_postings table to support manual job creation
-   **Production Ready**: All features tested E2E, centralized auth confirmed working, professional Mercor-style UI with purple/blue gradients
-   **MVP Limitations**: Admin tokens stored in-memory Set (persist until server restart), no explicit token expiry or revocation implemented (suitable for MVP, can be enhanced for production)

## External Dependencies

### AI Service

-   **OpenAI API**: Integrated via Replit's AI Integrations, utilizing GPT-4-Turbo for patent generation and the AI chat assistant.

### Database Service

-   **Neon Serverless PostgreSQL**: Used for persistent data storage, accessed via `@neondatabase/serverless` and managed with Drizzle ORM.

### Third-Party Libraries

-   **jsPDF**: For client-side PDF generation (industry summaries, USPTO documents).
-   **date-fns**: For date formatting and manipulation.
-   **nanoid**: For generating unique IDs.
-   **lucide-react**: Icon library.

### Build & Development Tools

-   **Vite**: Primary build tool and development server.
-   **esbuild**: Used for server-side bundling in production.
-   **TypeScript**: Ensures type safety.
-   **Tailwind CSS**: Utility-first CSS framework.

### Authentication Infrastructure

-   **Express session management** with `connect-pg-simple` for session-based authentication, with httpOnly session cookies.