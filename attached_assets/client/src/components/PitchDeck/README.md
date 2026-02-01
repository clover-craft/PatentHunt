# Reusable Pitch Deck Template

A clean, professional pitch deck template with simple fonts, colors, and navigation controls. Perfect for startup presentations, investor pitches, and project showcases.

## Features

- 🎨 **Simple, Professional Styling** - Clean fonts, semantic colors, minimal design
- ⌨️ **Keyboard Navigation** - Arrow keys, spacebar, and 'F' for fullscreen
- 📱 **Responsive Design** - Works on desktop and mobile
- 🎯 **Slide Indicators** - Visual dots showing current slide position
- 🔄 **Reusable Components** - Mix and match slide types for any presentation

## Quick Start

```tsx
import { 
  DeckNavigator, 
  TitleSlide, 
  ContentSlide, 
  MetricsSlide, 
  BulletSlide,
  TwoColumnSlide 
} from "@/components/PitchDeck/DeckTemplate";

export default function MyPitchDeck() {
  const slides = [
    <TitleSlide 
      title="Your Company Name"
      subtitle="One-line description of what you do"
      accent="Additional tagline or date"
    />,
    
    <BulletSlide 
      title="The Problem"
      bullets={[
        "Problem statement 1",
        "Problem statement 2",
        "Problem statement 3"
      ]}
    />,
    
    // Add more slides...
  ];

  return <DeckNavigator slides={slides} deckTitle="My Pitch Deck" />;
}
```

## Available Slide Types

### TitleSlide
Perfect for opening and closing slides with large, centered text.

```tsx
<TitleSlide 
  title="Main Title (Required)"
  subtitle="Optional subtitle text"
  accent="Optional accent/tagline text"
/>
```

### ContentSlide
General purpose slide with title and custom content area.

```tsx
<ContentSlide title="Your Title">
  <div className="space-y-6">
    {/* Your custom content here */}
    <p>Any React components or HTML</p>
  </div>
</ContentSlide>
```

### BulletSlide
Clean bullet point list for key points or features.

```tsx
<BulletSlide 
  title="Key Points"
  bullets={[
    "First bullet point",
    "Second bullet point",
    "Third bullet point"
  ]}
/>
```

### MetricsSlide
Display key numbers and statistics in a grid layout.

```tsx
<MetricsSlide 
  title="Our Metrics"
  metrics={[
    { label: "Users", value: "10K+", color: "text-green-600" },
    { label: "Revenue", value: "$1M", color: "text-accent" },
    { label: "Growth", value: "300%", color: "text-blue-600" }
  ]}
/>
```

### TwoColumnSlide
Split content into two columns for comparisons or parallel information.

```tsx
<TwoColumnSlide 
  title="Comparison"
  left={
    <div>
      <h3>Left Side</h3>
      <p>Content here...</p>
    </div>
  }
  right={
    <div>
      <h3>Right Side</h3>
      <p>Content here...</p>
    </div>
  }
/>
```

### Custom Slide
Create completely custom slides using the base Slide component.

```tsx
import { Slide } from "@/components/PitchDeck/DeckTemplate";

<Slide className="bg-gradient-to-r from-blue-500 to-purple-600">
  {/* Fully custom content */}
</Slide>
```

## Keyboard Controls

- **Arrow Right / Space** - Next slide
- **Arrow Left** - Previous slide
- **F** - Toggle fullscreen mode
- **Esc** - Exit fullscreen (browser default)

## Customization

### Colors
The template uses Tailwind CSS with shadcn/ui semantic colors:
- `text-accent` - Primary accent color
- `text-muted-foreground` - Secondary text
- `bg-card` - Card backgrounds
- Custom colors: `text-green-600`, `text-blue-600`, etc.

### Fonts
Uses system font stack for optimal loading and readability. Customize in your Tailwind config.

### Styling
All components accept a `className` prop for additional Tailwind classes:

```tsx
<ContentSlide title="Title" className="bg-gradient-to-r from-purple-500 to-pink-500">
  {/* Content */}
</ContentSlide>
```

## Example Deck Structure

A typical 10-slide pitch deck:

1. **Title Slide** - Company name and tagline
2. **Problem Slide** - What problem are you solving?
3. **Solution Slide** - Your product/service
4. **How It Works** - Step-by-step process
5. **Features** - Key features and benefits
6. **Metrics** - Traction and numbers
7. **Business Model** - How you make money
8. **Technology** - Your tech stack
9. **Competitive Advantage** - Why you'll win
10. **Closing Slide** - Call to action

## Routing

Add to your app router (example with Wouter):

```tsx
// App.tsx
import PitchDeck from "@/pages/PitchDeck";

// Add to routes
<Route path="/pitch" component={PitchDeck} />

// Exclude from layout (for fullscreen)
const noLayoutPages = ["/pitch"];
```

## Tips for Great Presentations

1. **Keep it Simple** - One main idea per slide
2. **Use Visuals** - Icons, charts, images over text walls
3. **Tell a Story** - Flow from problem → solution → impact
4. **Practice Timing** - Aim for 30-60 seconds per slide
5. **End Strong** - Clear call to action in final slide

## Adapting for Other Projects

This template is intentionally generic. To use for a new project:

1. Copy the `DeckTemplate.tsx` component (no changes needed)
2. Create a new page component (e.g., `MyProjectDeck.tsx`)
3. Import slide types and build your slide array
4. Customize content, colors, and branding

Example for a SaaS product:

```tsx
export default function SaaSPitchDeck() {
  const slides = [
    <TitleSlide title="MyApp" subtitle="Analytics for Modern Teams" />,
    <MetricsSlide title="Traction" metrics={[...]} />,
    // ... your slides
  ];
  
  return <DeckNavigator slides={slides} deckTitle="MyApp Pitch" />;
}
```

## License

Part of your project. Modify and reuse freely! 🚀
