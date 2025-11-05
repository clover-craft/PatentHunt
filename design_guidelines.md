# Design Guidelines: PatentHunt.AI

## Design Approach
**Professional Patent Platform**: Drawing inspiration from sophisticated legal-tech platforms with a focus on patent authenticity through vintage patent imagery, clean typography, and a purple-blue professional color scheme that evokes trust and innovation.

## Core Design Elements

### A. Color Palette

**Primary Colors:**
- Primary Purple: `hsl(262 83% 58%)` - Main brand color for CTAs, links, active states
- Secondary Blue: `hsl(217 91% 60%)` - Accent color for highlights and secondary actions
- Success/Novelty: `hsl(160 84% 39%)` - Patent novelty indicators, positive metrics
- Warning/Caution: `hsl(38 92% 50%)` - Medium scores, review needed states
- Destructive/Error: `hsl(0 84% 60%)` - Low scores, risks, prior art conflicts

**Neutral Colors (Light Mode):**
- Background: `hsl(0 0% 100%)` - Clean white page background
- Card Background: `hsl(0 0% 100%)` - White content cards
- Foreground: `hsl(222 47% 11%)` - Dark text for maximum readability
- Muted: `hsl(210 40% 96%)` - Subtle backgrounds for secondary elements
- Muted Foreground: `hsl(215 16% 47%)` - Secondary text, less emphasis
- Border: `hsl(214 32% 91%)` - Subtle separators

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

### C. Typography

**Font Families:**
- Primary: Inter (clean, professional sans-serif)
- Mono: JetBrains Mono / Fira Code (technical code/data)

**Type Scale:**
- Hero Heading: `text-3xl` to `text-6xl` with `font-bold`
- Section Heading: `text-2xl` to `text-4xl` with `font-semibold`
- Card Title: `text-xl` with `font-semibold`
- Body Large: `text-lg`
- Body: `text-base` (16px default)
- Small: `text-sm`
- Caption: `text-xs`

**Text Hierarchy:**
- Default: `text-foreground` - Primary content
- Secondary: `text-muted-foreground` - Supporting information
- Accent: Gradient text for hero headings using `bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent`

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

**Patent Cards:**
- White/elevated cards with hover shadows
- Score badges with semantic colors
- Expandable accordion sections
- USPTO document generation CTAs
- Industry tags with proper styling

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

### F. Layout System

**Spacing:**
- Consistent spacing scale: 2, 4, 6, 8, 12, 16
- Section padding: `py-8` to `py-16`
- Card padding: `p-4` to `p-8`
- Gap spacing: `gap-4` to `gap-8`

**Grid System:**
- Container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- Patent Cards: `grid-cols-1 lg:grid-cols-2 gap-6`
- Feature Highlights: `grid-cols-1 md:grid-cols-3 gap-4`
- Responsive breakpoints: sm, md, lg, xl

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
