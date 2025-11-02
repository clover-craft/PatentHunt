# patenthunt.ai

## Overview

PatenHunt.ai is an AI-powered patent discovery tool that generates comprehensive, defensible patent concepts from industry problems. It aims to transform vague industry challenges into detailed patent ideas, complete with claims, patentability scores, prior art analysis, risk assessment, and implementation roadmaps. This full-stack web application is designed for rapid patent concept validation and strategic IP development, enabling users to quickly assess and develop their intellectual property portfolio.

## User Preferences

Preferred communication style: Simple, everyday language.
Performance priority: Speed and responsiveness are key user concerns.
Authentication password: AIVHPATENT!!

## System Architecture

### Frontend Architecture

The frontend is built with **React 18** and **TypeScript**, utilizing **Wouter** for routing, **TanStack Query** for server state, and **React Hook Form** with **Zod** for form management. Styling is handled by **Tailwind CSS** with a custom design system based on **Radix UI** primitives and **shadcn/ui** components, following a card-based layout inspired by ProductHunt and Figma. The UI features a professional color palette, semantic color coding for patent scores, and a responsive spacing system. State management is primarily localized to components, with TanStack Query managing server state and React Hook Form handling form-specific state. Key pages include the Home Page for patent generation, a Dashboard for saved patents, and a comprehensive set of UI components like `PatentCard` and `InventorProfileModal`.

**Dashboard Performance Optimization**: The Dashboard component uses React `useMemo` and `useCallback` hooks to memoize expensive calculations including composite score calculations, patent filtering by search query, and industry grouping/ranking. This prevents unnecessary recalculations on every render, significantly improving performance when displaying large numbers of patents.

**Dashboard UX Enhancements (Latest)**:
- **Batch Job Progress Tracking**: Enhanced import indicators with individual progress cards showing completion percentage, progress bars, and remaining job counts for active batch imports
- **"New" Badge System**: Automatically displays a green "New" badge with sparkles icon on patents generated within the last 24 hours
- **Sorting Controls**: Dropdown selector to sort patents by "Newest First" or "Oldest First" while maintaining industry grouping
- **Industry Dropdown**: Patent creation form now uses a dropdown with 20 predefined industries (Aerospace, AI/ML, Healthcare, etc.) plus a custom industry option for flexibility

### AI Chat Assistant

A floating chat interface powered by **OpenAI GPT-5** provides real-time assistance on patent questions, USPTO processes, and application guidance. It is globally accessible and offers explanations of patent concepts, filing procedures, patent evaluation metrics, and general IP strategy.

### Industry Summary Download Feature

This feature allows authenticated users to download comprehensive PDF reports summarizing all patent ideas within a specific industry category from the Dashboard. Reports include an executive summary, portfolio metrics, market analysis with robust value parsing (e.g., $1.2M, $5.3B), top 10 patent opportunities, and detailed patent cards, all professionally formatted for investor presentations. The backend aggregates user patents by industry, calculates metrics, and generates PDFs using `jsPDF`.

### Expert Feedback System

This system enables subject matter experts to review patent ideas and provide viability assessments. Feedback can be submitted via a modal, including ratings and detailed comments, and is accessible to all users, including shared patent viewers. An admin panel at `/admin/feedback` allows administrators to review, filter, and manage all submitted feedback, with status updates and an audit trail.

### USPTO Document Generation

The system can generate complete USPTO-compliant provisional patent application packages in two formats:
1. **PDF Package**: 6 PDFs in a downloadable ZIP file including Cover Sheet (SB-16), Application Data Sheet (ADS), Specification, Drawings, Declaration, and Combined Packet
2. **Google Apps Script**: Generates a runnable script that creates USPTO-compliant Google Docs with proper formatting

Features:
- Multi-profile inventor system with entity status options (Micro Entity, Small Entity, Individual Inventor)
- USPTO generation available immediately after patent creation on Home page
- Dual format support (PDF or Google Apps Script) via USPTOFormatModal
- Robust error handling for content formatting issues

### Backend Architecture

The backend is developed with **Node.js** and **Express** using **TypeScript** and ESM modules. It provides RESTful APIs for patent generation, retrieval, inventor profile management, USPTO document generation, and feedback handling. Business logic is abstracted for AI integration (`openai.ts`), and request validation uses shared Zod schemas. Error handling includes appropriate HTTP status codes.

**Deployment Health Check Optimization**: The server startup sequence is optimized for fast deployment health checks. The server starts listening on port 5000 immediately (responds to health checks in ~50ms), then runs expensive initialization operations (database setup, batch job recovery) in the background. This ensures deployment health checks pass while initialization completes asynchronously.

**Health Check Endpoint**: `GET /` returns `{"status":"ok","service":"patenthunt.ai"}` with 200 status code for deployment monitoring.

**Error Handling**: Graceful error handling prevents server crashes. Includes unhandled rejection handlers, uncaught exception handlers, and error middleware that logs errors without throwing.

### Data Storage

The project utilizes a **PostgreSQL Database** via Neon serverless, managed with **Drizzle ORM**. The database stores user information, multiple inventor profiles per user, patent records with detailed metadata and ideas, expert feedback, and batch job tracking. The schema is defined with Drizzle ORM and validated using shared Zod schemas, ensuring type safety across the application.

**Database Performance**: The schema includes comprehensive indexes on frequently queried columns:
- **patents table**: userId, generatedAt, industry, batchJobId
- **batchJobs table**: userId, createdAt, status
- **inventorProfiles table**: userId
- **feedback table**: patentId, status

These indexes significantly speed up Dashboard queries and related API endpoints. Legacy columns (linkedinUrl, linkedinProfileData) are preserved in the schema to prevent data loss from existing records.

**Null-Safety Improvements**: The parseMarketValue utility function includes null-safe guards to handle legacy patents with missing market value data, preventing Dashboard crashes when rendering older patent records.

## External Dependencies

### AI Service

- **OpenAI API**: Integrated via Replit's AI Integrations service, specifically using the **GPT-4-Turbo** model for patent idea generation and AI chat assistant capabilities.

### Database Service

- **Neon Serverless PostgreSQL**: Used for persistent data storage, accessed via `@neondatabase/serverless` driver and managed with **Drizzle ORM**.

### Third-Party Libraries

- **jsPDF**: For client-side PDF generation (industry summaries, USPTO documents).
- **date-fns**: For date formatting and manipulation.
- **nanoid**: For generating compact, unique IDs.
- **lucide-react**: Icon library for consistent UI elements.

### Build & Development Tools

- **Vite**: Primary build tool and development server.
- **esbuild**: Used for server-side bundling in production.
- **TypeScript**: Ensures type safety across the full stack.
- **Tailwind CSS**: Utility-first CSS framework.

### Authentication Infrastructure

- **Express session management** with `connect-pg-simple` provides session-based authentication
- Logout endpoint properly clears session cookie (`connect.sid`) to ensure users are fully logged out
- Session cookies are httpOnly for security and have appropriate expiration times

### Mobile Responsiveness

The application is fully responsive on mobile devices (tested at 390px viewport width) with:
- **Header**: Responsive layout with smaller icons and shortened button labels on mobile
- **Stat Cards**: 2-column grid on mobile vs 6-column on desktop, with smaller text and padding
- **Accordion Triggers**: Vertical stacking of elements on mobile with responsive text sizes
- **Button Labels**: Shortened text on mobile (e.g., "New" vs "Generate New", "PDF" vs "Download Portfolio Summary")
- **Patent Cards**: Text wrapping with `break-words` to prevent overflow
- **CSV Import**: Full text wrapping for long industry names and problem descriptions
- No horizontal scrolling on any page when viewed on mobile devices

### Top 10 Cross-Industry Rankings

The Dashboard now features a "Top 10 Ideas - All Industries" section that displays the strongest patent opportunities ranked across all categories. Ideas are ranked by a **composite score** (0-100) calculated from:
- **35% Novelty** - Uniqueness of the invention
- **35% Defensibility** - Strength of legal protection
- **20% Speed to Claim** - How quickly a claim can be filed
- **10% Market Value** - Size of the market opportunity

The top 3 ideas receive special highlighting (#1 gold, #2 silver, #3 bronze badges).