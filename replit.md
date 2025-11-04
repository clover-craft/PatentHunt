# PatentHunt.AI

## Overview

PatentHunt.AI is an AI-powered platform designed to transform industry problems into defensible patent concepts for a tight-knit team of collaborators. It generates detailed patent ideas, including claims, patentability scores, prior art analysis, and implementation roadmaps. The platform supports rapid patent validation, strategic IP development, and features an expert recruitment marketplace. Designed for internal team collaboration rather than public marketplace use.

## User Preferences

Preferred communication style: Simple, everyday language.
Performance priority: Speed and responsiveness are key user concerns.

## Authentication Credentials

**Regular Users:**
- Username: `default` - Password: `AIVHPATENT2025` (130 patents)
- Username: `mike@mmivip.com` - Password: `AIVHPATENT2025` (37 patents)

**Admin Access:**
- Username: `admin` - Password: `patenthunt2025`
- Admin login redirects to `/generate` (patent workspace)
- Admin sees ALL patents from ALL users in the "All Patent Ideas" tab
- Admin can create patents and review all team members' patents in one place

## System Architecture

### UI/UX Decisions

The frontend utilizes React 18, TypeScript, and Tailwind CSS with Radix UI and shadcn/ui components, adhering to a card-based layout. It features a professional color palette with semantic color coding for patent scores, a responsive design, and performance optimizations using `useMemo` and `useCallback`. Key UI elements include batch job tracking, sorting controls, and an industry dropdown. The job board and application pages are designed with superior visual elements, including gradient styling, professional badges, and tabbed interfaces, exceeding industry standards like Mercor.

### Technical Implementations

The system includes:
-   **World-Class Marketing Homepage**: A production-ready landing page at `/` featuring 10 premium sections: Hero (full viewport with animated gradient), Stats Bar (animated counters), How It Works (3 cards), Expert Marketplace Preview (real-time job cards), Industries (20 interactive pills), Testimonials (3 expert reviews), For Companies (3 benefits), Security & Trust (5 badges), Final CTA (gradient section), and Professional Footer. Built with Framer Motion animations, glass-morphism effects, TanStack Query for data fetching, premium skeleton loading states, and comprehensive error handling. All sections are fully responsive and feature scroll-triggered animations using `useInView`.
-   **AI Chat Assistant**: A global, floating chat powered by OpenAI GPT-5 for real-time patent, USPTO, and IP strategy assistance.
-   **Industry Summary Download**: Authenticated users can download comprehensive PDF reports of patent ideas within industries, generated via `jsPDF`.
-   **Expert Feedback System**: Allows subject matter experts to review and rate patent ideas, with an admin panel for management.
-   **USPTO Document Generation**: Generates USPTO-compliant provisional patent application packages as ZIP files containing PDFs and as Google Apps Scripts.
-   **Expert Job Board System**: Automatically generates expert recruitment listings for patent ideas. It classifies patents by industry, assesses complexity, calculates pay rates, and creates professional HTML job postings. The system includes a public job board, detailed job/application pages with Zod validation, and an admin dashboard for job and application management.
-   **Expert Profile System**: A comprehensive system for experts to manage their profiles, track earnings, and manage referrals, secured with session-based authentication.
-   **Inventor Profile Management**: Multiple inventor profile support allowing users to create and manage different inventor identities for USPTO document generation. Features profile selector modal with card-based UI for choosing existing profiles or creating new ones when generating provisional patents.
-   **Reusable Pitch Deck Template**: Professional presentation system with keyboard navigation, fullscreen support, and reusable slide components (TitleSlide, ContentSlide, MetricsSlide, BulletSlide, TwoColumnSlide). Features clean design with simple fonts and semantic colors, optimized for investor presentations and project showcases.

### System Design Choices

The backend is built with Node.js and Express, using TypeScript and ESM modules, providing RESTful APIs for all core functionalities. Business logic is abstracted for AI integration, and request validation uses shared Zod schemas. Error handling is robust, and server startup is optimized. Data is stored in a PostgreSQL Database via Neon serverless, managed with Drizzle ORM, with a schema designed for performance, including comprehensive indexing and null-safety improvements. Authentication is token-based for admins and session-based for experts, utilizing `connect-pg-simple` for secure session management.

### Security & IP Protection

**Critical IP Protection Rules:**
- **Patent Data Privacy**: All patent data is private and requires authentication. Public patent sharing is disabled.
- **Job Board Confidentiality**: Expert job descriptions are intentionally vague and NEVER mention "patent", "IP", "claims", or reveal technical solutions. Job postings frame opportunities as "confidential consulting engagements" or "innovation validation projects" to protect intellectual property.
- **Job Board System**: **ONE JOB PER INDUSTRY** - Job postings consolidate all patents within an industry. When new patents are created:
  - If industry has no open job → create new industry job
  - If industry has open job → increment patent_count and create hidden reference entry for idempotency
  - Prevents double-counting via `getJobPostingByPatentId` check
- **Admin Job Regeneration**: Admin endpoint `/api/admin/regenerate-industry-jobs` creates/updates ONE job per industry with patents.

## Routing Structure

-   **`/`** - World-class marketing landing page (LandingPage.tsx)
-   **`/generate`** - **Primary admin workspace** - Patent generation tool with tabbed interface:
    -   **Tab 1: "Generate Patent"** - Create new patent ideas via Single Query or Batch CSV Import
    -   **Tab 2: "All Patent Ideas"** - View all existing patents (admin sees ALL users' patents, regular users see only their own)
    -   Admin users are redirected here after login for simplified workflow
-   **`/experts/opportunities`** - Expert job board marketplace
-   **`/experts/job/:id`** - Individual job detail pages
-   **`/dashboard`** - User dashboard for patent history
-   **`/admin`** - Legacy admin dashboard (still available but not the default landing page)
-   **`/pitch`** - Professional pitch deck presentation (fullscreen, keyboard navigation)

## External Dependencies

-   **OpenAI API**: Used for AI services, including patent generation (GPT-4-Turbo) and the AI chat assistant (GPT-5).
-   **Neon Serverless PostgreSQL**: The primary database service for persistent data storage.
-   **jsPDF**: Client-side library for generating PDF reports and USPTO documents.
-   **Framer Motion**: Animation library for scroll-triggered animations and motion effects on the marketing homepage.
-   **date-fns**: Library for date formatting and manipulation.
-   **nanoid**: Used for generating unique identifiers.
-   **lucide-react**: Icon library for the user interface.
-   **Vite**: Main build tool and development server.
-   **esbuild**: Used for production server-side bundling.
-   **TypeScript**: Ensures type safety across the project.
-   **Tailwind CSS**: Utility-first CSS framework for styling.
-   **connect-pg-simple**: For PostgreSQL-backed session storage with Express.