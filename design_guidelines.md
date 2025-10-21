# Design Guidelines: AI-Powered Patent Idea Generator

## Design Approach
**Reference-Based Approach**: Drawing inspiration from ProductHunt's clean card layouts and Figma's professional dashboard design, emphasizing rapid information consumption and clear data hierarchy for a professional SaaS tool.

## Core Design Elements

### A. Color Palette

**Primary Colors:**
- Primary Blue: #2563EB (professional, trustworthy - main CTAs, links, active states)
- Success Green: #10B981 (novelty indicators, positive metrics, success states)
- Accent Gold: #F59E0B (premium features, high-value indicators, attention elements)

**Neutral Colors:**
- Background: #F8FAFC (light grey - page background)
- Card Background: #FFFFFF (white - content cards, modals)
- Text Primary: #1E293B (slate - headings, body text)
- Text Secondary: #64748B (muted text for descriptions)
- Borders: #E2E8F0 (subtle card separators)

**Semantic Colors:**
- Success: #10B981 (patent novelty ≥7/10)
- Warning: #F59E0B (medium patentability scores)
- Error: #EF4444 (low scores, risks, prior art conflicts)

### B. Typography

**Font Families:**
- Primary: Inter (body text, UI elements)
- Secondary: SF Pro Display (headings, emphasis)

**Type Scale:**
- Hero Heading: text-5xl/text-6xl font-bold (48-60px)
- Section Heading: text-3xl/text-4xl font-semibold (30-36px)
- Card Title: text-xl font-semibold (20px)
- Body Large: text-lg (18px)
- Body: text-base (16px)
- Small: text-sm (14px)
- Caption: text-xs (12px)

### C. Layout System

**Spacing Units:** Use Tailwind spacing primitives of 2, 4, 8, 12, 16 (e.g., p-4, m-8, gap-12)
- Micro spacing: p-2, gap-2 (8px)
- Standard spacing: p-4, m-4, gap-4 (16px)
- Section spacing: py-8, px-8 (32px)
- Large spacing: py-12, gap-12 (48px)
- Hero spacing: py-16 (64px)

**Grid System:**
- Container: max-w-7xl mx-auto px-4 md:px-8
- Patent Cards Grid: grid-cols-1 lg:grid-cols-2 gap-6
- Feature Grid: grid-cols-1 md:grid-cols-3 gap-8
- Dashboard: max-w-6xl mx-auto

### D. Component Library

**Input Form:**
- Clean card with shadow-lg border border-gray-100
- Labeled inputs with focus:ring-2 ring-blue-500
- Textarea for problem description (min-h-32)
- Dropdown for number of ideas (1-5)
- Primary CTA: "Generate Patents" - large button with bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg
- Loading state: Spinner + "AI Analyzing..." text

**Patent Cards:**
- White cards with shadow-md hover:shadow-xl transition
- Header: Patent number badge + 10-word title (text-xl font-semibold)
- Problem statement in muted text
- Solution highlight in primary color
- Market value badge with gold accent ($XM opportunity)
- Claims section with bullet points
- Score badges: Novelty (green ≥7), Defensibility, Market Value
- Action buttons: Download PDF (outline), Save (primary), Share (ghost)
- Expandable sections for prior art gaps, risks, next steps

**Score Display:**
- Badge format: rounded-full px-3 py-1 with colored backgrounds
- Green background for high scores (≥7/10)
- Amber for medium (5-6/10)
- Red outline for low (<5/10)
- Include icon indicators (checkmark, warning, alert)

**Dashboard:**
- Sidebar navigation (desktop) / bottom nav (mobile)
- Stats overview cards: Total patents, Total market value, Average novelty
- Saved patents list with filters (by industry, score, date)
- Export controls (PDF/CSV buttons)

**Navigation:**
- Clean header with logo left, nav center, CTA right
- Mobile: Hamburger menu
- Sticky on scroll with subtle shadow

**Buttons:**
- Primary: bg-blue-600 hover:bg-blue-700 text-white shadow-sm
- Secondary: bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50
- Ghost: text-blue-600 hover:bg-blue-50
- Icon buttons for actions (download, share, delete)

**Data Visualization:**
- Progress bars for scores using gradient fills
- Stat cards with large numbers + small labels
- Prior art gap indicators with checkmark/x icons

### E. Visual Treatment

**Cards & Surfaces:**
- Subtle shadows: shadow-sm for hover states, shadow-lg for active cards
- Rounded corners: rounded-lg (8px) for cards, rounded-xl (12px) for modals
- Border treatment: border border-gray-100 for definition

**Interactions:**
- Hover states: subtle scale transform (hover:scale-[1.02]) on cards
- Focus states: ring-2 ring-blue-500 ring-offset-2
- Loading states: skeleton screens with pulse animation
- Transitions: transition-all duration-200 for smooth interactions

**Status Indicators:**
- Green badges with "Novel" text for high patentability
- Red badges with "Pivot Needed" for prior art conflicts
- Amber badges for "Review Recommended"

## Images

**No hero image** - This is a utility-focused SaaS tool prioritizing rapid information entry and results display.

**Icon Usage:**
- Heroicons throughout UI (outline for navigation, solid for emphasis)
- Patent-specific icons: lightbulb (ideas), shield (defensibility), chart (market value), document (claims)

## Page Layouts

**Homepage/Input Form:**
- Centered card layout (max-w-2xl)
- Brief value proposition above form (1-2 lines)
- Form fields with generous spacing (gap-6)
- Prominent "Generate Patents" button

**Results Dashboard:**
- Grid layout for 5 patent cards
- Filter/sort controls above grid
- Each card with consistent information hierarchy
- Quick action buttons visible on hover

**User Dashboard:**
- Left sidebar with saved patents list
- Main area showing selected patent details
- Top stats bar with key metrics
- Export options in header

**Mobile Considerations:**
- Stack all cards vertically
- Collapsible sections for long content
- Fixed bottom CTA buttons
- Touch-friendly tap targets (min 44px)