# Design Guidelines: PatentHunt.AI

## Design Approach
**Professional SaaS Patent Dashboard**: Modern, clean interface inspired by enterprise-grade SaaS products. Combines professional blue/purple branding with sophisticated patent management UI. Every element serves a clear purpose with proper visual weight.

## Core Design Elements

### A. Color Palette (Updated Professional Theme)

**Primary Colors:**
- Primary Blue: `hsl(217 91% 60%)` (#2563EB) - Main brand color for CTAs, links, active states
- Secondary Purple: `hsl(262 83% 58%)` (#7C3AED) - Accent color for highlights and secondary actions
- Success Green: `hsl(142 76% 36%)` (#10B981) - Filed patents, positive metrics, success states
- Warning Amber: `hsl(38 92% 50%)` (#F59E0B) - Pending review, medium priority items
- Destructive Red: `hsl(0 84% 60%)` - Low scores, risks, critical issues

**Neutral Colors (Light Mode):**
- Background: `hsl(210 20% 98%)` (#F9FAFB) - Light gray page background
- Card Background: `hsl(0 0% 100%)` (#FFFFFF) - Pure white content cards
- Foreground: `hsl(222 47% 11%)` (#111827) - Dark text for headings
- Body Text: `hsl(220 9% 46%)` (#4B5563) - Medium gray for body content
- Metadata Text: `hsl(220 9% 63%)` (#9CA3AF) - Light gray for metadata, timestamps
- Border: `hsl(214 32% 91%)` - Subtle separators and card borders

**Neutral Colors (Dark Mode):**
- Background: `hsl(222 47% 11%)` - Deep navy background
- Card Background: `hsl(222 47% 13%)` - Slightly elevated cards
- Foreground: `hsl(210 40% 98%)` - Light text
- Muted: `hsl(217 33% 17%)` - Subtle backgrounds
- Muted Foreground: `hsl(215 20% 65%)` - Secondary text
- Border: `hsl(217 33% 17%)` - Subtle separators

### B. Patent-Themed Backgrounds

**Blueprint Grid Pattern:**
- Subtle grid overlay mimicking patent blueprint paper
- Applied via `.patent-blueprint-bg` class
- Creates technical, professional atmosphere
- Adapts to light/dark mode automatically

**Vintage Patent Texture:**
- Ultra-subtle vintage patent drawing overlay
- Applied via `.patent-texture` class
- Uses actual patent drawings at 3-5% opacity
- Adds authenticity without distraction
- Mix-blend-mode in dark mode for proper integration

### C. Typography (Professional SaaS Standards)

**Font Families:**
- Primary: Inter or SF Pro Display (modern, professional sans-serif)
- Mono: JetBrains Mono / Fira Code (technical code/data)

**Type Scale:**
- Page Title: `text-2xl` (24px) with `font-bold` - Main page headings
- Patent Card Title: `text-lg` (18px) with `font-semibold` - Card headings
- Body Text: `text-sm` (14px) with `font-normal` - Main content
- Metadata/Tags: `text-xs` (12px) with `font-medium` - Timestamps, labels
- Line Height: 1.6 for body text, 1.2 for headings

**Text Hierarchy:**
- Headings: `text-[#111827]` (#111827) - Maximum contrast
- Body: `text-[#4B5563]` (#4B5563) - Standard reading text
- Metadata: `text-[#9CA3AF]` (#9CA3AF) - Secondary information
- Text Truncation: Use `line-clamp-2` for descriptions (2 lines max with ...)

### D. Component Library

**Empty States:**
- Large glowing icon with pulse effect
- Gradient background orbs for depth
- Feature highlights in grid with glass-morphism cards
- Professional without being playful
- USPTO compliance, Expert validation, AI-powered badges

**Input Forms:**
- Clean cards with subtle shadows (`shadow-lg`)
- Focused ring states (`ring-2 ring-primary`)
- Clear labels and validation states
- Primary CTAs with gradient hover effects

**Patent Cards (Redesigned):**
- White background (#FFFFFF) with subtle shadow: `shadow-sm` (0 2px 8px rgba(0,0,0,0.06))
- Hover effect: Lift with increased shadow (`hover:-translate-y-1 hover:shadow-lg` with 200ms transition)
- Status badge in top-right corner with colored dot + text (Filed/Pending/In Progress)
- Icon for patent type (AI, Blockchain, etc.) in top-left corner
- Technology tags as rounded pills with light backgrounds (`bg-blue-50`, `bg-purple-50`)
- Action buttons: "View Details" and "Export" as ghost buttons at bottom
- Filed date displayed with calendar icon
- Spacing: 24px between cards, 16px padding inside cards
- Rounded corners: `rounded-lg` (12px)
- Border: 1px solid rgba(0,0,0,0.08)

**Tabs:**
- Clean tab interface with glow effect on hover
- Consistent with overall purple theme
- Clear active states

**Buttons:**
- Primary: Purple with white text
- Secondary: Blue with white text
- Outline: Transparent with colored borders
- Ghost: Minimal for tertiary actions
- Size variants: `sm`, `default`, `lg`, `icon`

**Badges:**
- Semantic color coding for scores
- Rounded pills for tags
- Clear visual hierarchy

### E. Visual Treatment

**Shadows & Depth:**
- Subtle elevation with CSS custom properties
- Hover states increase shadow depth
- Glass-morphism effects with `backdrop-blur`
- Consistent shadow system from 2xs to 2xl

**Interactions:**
- Smooth transitions (`transition-all duration-200`)
- Hover elevation with automatic contrast adjustment
- Focus rings for accessibility (`ring-2 ring-primary`)
- Loading states with skeleton screens and spinners

**Status Indicators:**
- Color-coded scores (green ≥7, amber 5-6, red <5)
- Progress bars for batch operations
- Real-time updates with polling
- Clear iconography (Shield, Award, Lightbulb, Sparkles)

**Backgrounds:**
- Blueprint grid pattern for technical feel
- Vintage patent texture overlays (3-5% opacity)
- Gradient accents in footers and hero sections
- Decorative blur orbs for depth

### F. Layout System (SaaS Dashboard Layout)

**Spacing:**
- Page margins: 40px (`px-10 py-10`)
- Section spacing: 32px (`space-y-8`)
- Card spacing: 24px between cards (`gap-6`)
- Card padding: 16px inside (`p-4`)
- Consistent spacing scale: 4, 8, 12, 16, 24, 32, 40

**Grid System (Responsive Masonry Layout):**
- Desktop: 3-column card grid (`grid-cols-3 gap-6`)
- Tablet: 2-column grid (`md:grid-cols-2 gap-6`)
- Mobile: Single column (`grid-cols-1 gap-4`)
- Container: `max-w-7xl mx-auto px-10`
- Card heights: Auto-fit content (no fixed heights)

**Page Layouts:**
- Blueprint background on all major pages
- Patent texture overlay for authenticity
- Consistent header/footer structure
- Clean breadcrumb navigation

## Images & Assets

**Vintage Patent Drawings:**
- 6 vintage patent drawings available in `attached_assets/stock_images/`
- Used as subtle background textures at low opacity
- Never used as hero images to maintain focus on content
- Adds authenticity and professional patent atmosphere

**Icon Usage:**
- Lucide React icons throughout
- Shield: USPTO compliance, legal protection
- Award: Expert validation, quality
- Lightbulb: Ideas, innovation, patents
- Sparkles: AI-powered features
- FileText: Documents, PDFs
- Trophy: Success, achievement

## Accessibility

**Contrast:**
- WCAG AA compliant color combinations
- Foreground text carefully chosen for readability
- Muted text maintains 4.5:1 minimum ratio
- Dark mode with inverted contrast ratios

**Interactive Elements:**
- Minimum 44px touch targets on mobile
- Clear focus indicators with ring states
- Hover states for all clickable elements
- Loading states with aria-labels

**Typography:**
- Minimum 16px base font size
- Comfortable line height (1.5 to 1.75)
- Clear hierarchy with size and weight
- Sufficient contrast in all modes

## Dark Mode

**Strategy:**
- Automatic theme toggle
- Inverted color schemes
- Adjusted shadow opacity
- Blueprint grid adapts to dark backgrounds
- Patent textures use `mix-blend-mode: soft-light`

**Implementation:**
- `.dark` class on root element
- CSS custom properties for all colors
- Automatic contrast adjustments
- Seamless transitions between modes

## Mobile Considerations

**Responsive Design:**
- Mobile-first approach
- Stack cards vertically on mobile
- Icon-only buttons with aria-labels
- Touch-friendly spacing
- Collapsible sections for long content

**Navigation:**
- Hamburger menu for mobile
- Fixed header with blur backdrop
- Bottom navigation where appropriate
- Breadcrumbs adapt to screen size

## Performance

**Optimizations:**
- Blueprint grid uses pure CSS (no images)
- Vintage texture at minimal file size
- Backdrop-blur for glass effects
- Efficient animations with CSS transforms
- Lazy loading for off-screen content

## Recent Updates (January 2026)

### Configurable Ideas Per Query
- Added "Ideas per question" dropdown selector to CSV bulk import (1-10 range)
- Single generation form now supports 1-10 ideas instead of 1-5
- Process button shows total ideas calculation (e.g., "Process 6 Queries (30 ideas total)")
- Selector styled consistently with existing form controls

### Cloud Run Deployment Optimizations
- Health check endpoints respond immediately before route registration
- Routes registered synchronously before server listens
- Background tasks deferred via `setImmediate()` for faster startup

### Industry-Level Aggregation
- Dashboard displays complete industry rollups (e.g., 100+ ideas per industry)
- Ideas grouped by industry rather than broken into 5-idea chunks
- Accordion UI maintains performance with large datasets
