# patenthunt.ai

## Overview

PatenHunt.ai is an AI-powered patent discovery tool that generates comprehensive, defensible patent concepts from industry problems. It aims to transform vague industry challenges into detailed patent ideas, complete with claims, patentability scores, prior art analysis, risk assessment, and implementation roadmaps. This full-stack web application is designed for rapid patent concept validation and strategic IP development, enabling users to quickly assess and develop their intellectual property portfolio.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend is built with **React 18** and **TypeScript**, utilizing **Wouter** for routing, **TanStack Query** for server state, and **React Hook Form** with **Zod** for form management. Styling is handled by **Tailwind CSS** with a custom design system based on **Radix UI** primitives and **shadcn/ui** components, following a card-based layout inspired by ProductHunt and Figma. The UI features a professional color palette, semantic color coding for patent scores, and a responsive spacing system. State management is primarily localized to components, with TanStack Query managing server state and React Hook Form handling form-specific state. Key pages include the Home Page for patent generation, a Dashboard for saved patents, and a comprehensive set of UI components like `PatentCard` and `InventorProfileModal`.

### AI Chat Assistant

A floating chat interface powered by **OpenAI GPT-5** provides real-time assistance on patent questions, USPTO processes, and application guidance. It is globally accessible and offers explanations of patent concepts, filing procedures, patent evaluation metrics, and general IP strategy.

### LinkedIn Profile to Patent Generator

**NEW FEATURE**: Transform any LinkedIn profile into targeted patent ideas by analyzing career history and industry expertise.

**How It Works:**
1. User enters a LinkedIn profile URL (e.g., https://www.linkedin.com/in/username/)
2. System fetches profile data via RapidAPI Fresh LinkedIn Scraper API
3. AI analyzes work experience, education, skills, and career trajectory
4. Identifies primary industry, subdomain, and key problems the person likely faces
5. Automatically generates 1-5 patent ideas tailored to their expertise

**Key Features:**
- Profile Analysis: Extracts name, headline, work history, education, and skills
- Industry Detection: Identifies primary industry (e.g., Healthcare, Fintech, Cybersecurity)
- Problem Identification: Analyzes career context to find valuable patent opportunities
- Auto-Generation: Creates patents without manual industry/problem input
- Source Tracking: Stores LinkedIn URL and profile data with generated patents

**Technical Implementation:**
- Frontend: `LinkedInImport.tsx` component with tabbed interface on Home page
- Backend API Endpoints:
  - `POST /api/linkedin/analyze`: Fetch profile + AI analysis (returns industry/subdomain/problem)
  - `POST /api/linkedin/generate-patents`: Full pipeline (fetch → analyze → generate → save)
- LinkedIn Service: `server/linkedin.ts` handles RapidAPI integration
- AI Analysis: `analyzeLinkedInProfile()` in `server/openai.ts` uses GPT-4o to extract problems
- Database: `linkedinUrl` and `linkedinProfileData` JSONB fields in patents table

**API Integration:**
- Service: RapidAPI Fresh LinkedIn Scraper API
- Endpoint: `https://fresh-linkedin-scraper-api.p.rapidapi.com/api/v1/user/profile`
- Authentication: Requires `RAPIDAPI_KEY` environment variable
- Subscription: Free tier available, paid plans start at ~$200/month for 100K requests

**User Flow:**
1. Navigate to Home page → "LinkedIn Profile" tab
2. Enter LinkedIn URL and number of ideas (1-5)
3. Click "Analyze Profile" to preview AI analysis (optional)
4. Click "Generate Patents" to create and save patent ideas
5. Redirects to Dashboard with newly generated patents

### Industry Summary Download Feature

This feature allows authenticated users to download comprehensive PDF reports summarizing all patent ideas within a specific industry category from the Dashboard. Reports include an executive summary, portfolio metrics, market analysis with robust value parsing (e.g., $1.2M, $5.3B), top 10 patent opportunities, and detailed patent cards, all professionally formatted for investor presentations. The backend aggregates user patents by industry, calculates metrics, and generates PDFs using `jsPDF`.

### Expert Feedback System

This system enables subject matter experts to review patent ideas and provide viability assessments. Feedback can be submitted via a modal, including ratings and detailed comments, and is accessible to all users, including shared patent viewers. An admin panel at `/admin/feedback` allows administrators to review, filter, and manage all submitted feedback, with status updates and an audit trail.

### USPTO Document Generation

The system can generate complete USPTO-compliant provisional patent application packages, comprising 6 PDFs in a downloadable ZIP file. This includes a Cover Sheet (SB-16), Application Data Sheet (ADS), Specification, Drawings, Declaration, and a Combined Packet. It supports a multi-profile inventor system, allowing users to select or create inventor profiles with varying entity statuses (Micro Entity, Small Entity, Individual Inventor) to ensure correct fee declarations.

### Backend Architecture

The backend is developed with **Node.js** and **Express** using **TypeScript** and ESM modules. It provides RESTful APIs for patent generation, retrieval, inventor profile management, USPTO document generation, and feedback handling. Business logic is abstracted for AI integration (`openai.ts`), and request validation uses shared Zod schemas. Error handling includes appropriate HTTP status codes.

### Data Storage

The project utilizes a **PostgreSQL Database** via Neon serverless, managed with **Drizzle ORM**. The database stores user information, multiple inventor profiles per user, patent records with detailed metadata and ideas, expert feedback, and batch job tracking. The schema is defined with Drizzle ORM and validated using shared Zod schemas, ensuring type safety across the application.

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

- **Express session management** with `connect-pg-simple` is prepared for future authentication features.