# PatentHunt.AI - Mobile Responsiveness Guide

This document outlines mobile responsiveness standards and best practices for the PatentHunt.AI application.

## Breakpoints

Using Tailwind CSS default breakpoints:

| Breakpoint | Min Width | Target Devices |
|------------|-----------|----------------|
| `default` | 0px | Mobile phones |
| `sm` | 640px | Large phones, small tablets |
| `md` | 768px | Tablets |
| `lg` | 1024px | Laptops |
| `xl` | 1280px | Desktops |
| `2xl` | 1536px | Large desktops |

## Mobile-First Design Principles

1. **Start with mobile layout** and add complexity for larger screens
2. **Touch targets minimum 44px** height/width
3. **No horizontal scrolling** at any breakpoint
4. **Readable text** without zooming (minimum 16px base)
5. **Collapsible navigation** on mobile

---

## Component-Specific Guidelines

### Sidebar Navigation

```tsx
// Mobile: Sheet/drawer overlay
// Desktop: Fixed sidebar

<SidebarProvider>
  <Sidebar collapsible="icon"> {/* Collapses to icons on tablet */}
    {/* Content */}
  </Sidebar>
  <SidebarInset>
    <SidebarTrigger /> {/* Hamburger on mobile */}
    {/* Main content */}
  </SidebarInset>
</SidebarProvider>
```

### Cards

```tsx
// Grid layout responsive pattern
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {items.map(item => <Card key={item.id} />)}
</div>
```

### Forms

```tsx
// Full-width inputs on mobile
<Input className="w-full h-12 text-base touch-manipulation" />

// Touch-friendly select
<Select>
  <SelectTrigger className="h-12 touch-manipulation">
    <SelectValue />
  </SelectTrigger>
  <SelectContent className="max-h-[60vh]">
    <SelectItem className="min-h-[44px] py-3 touch-manipulation">
      Option
    </SelectItem>
  </SelectContent>
</Select>
```

### Buttons

```tsx
// Touch-friendly buttons
<Button className="min-h-[44px] touch-manipulation">
  Action
</Button>

// Full-width on mobile, auto on desktop
<Button className="w-full sm:w-auto">
  Submit
</Button>
```

### Tables

```tsx
// Horizontal scroll wrapper for tables
<div className="overflow-x-auto -mx-4 px-4">
  <Table className="min-w-[600px]">
    {/* Table content */}
  </Table>
</div>

// Or use card layout on mobile
<div className="hidden md:block">
  <Table>{/* ... */}</Table>
</div>
<div className="md:hidden space-y-4">
  {items.map(item => <MobileCard key={item.id} item={item} />)}
</div>
```

### Modals/Dialogs

```tsx
// Full-screen on mobile, centered on desktop
<Dialog>
  <DialogContent className="max-w-lg w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto">
    {/* Content */}
  </DialogContent>
</Dialog>
```

---

## Text Responsiveness

```tsx
// Responsive headings
<h1 className="text-2xl sm:text-3xl md:text-4xl font-bold">
  Page Title
</h1>

// Responsive body text
<p className="text-sm sm:text-base leading-relaxed">
  Body content
</p>

// Truncate long text with tooltip
<span className="truncate max-w-[200px]" title={fullText}>
  {fullText}
</span>
```

---

## Spacing Responsiveness

```tsx
// Responsive padding
<div className="p-4 sm:p-6 md:p-8">
  {/* Content */}
</div>

// Responsive gaps
<div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
  {/* Items */}
</div>

// Responsive margins
<section className="my-8 sm:my-12 md:my-16">
  {/* Section content */}
</section>
```

---

## Navigation Patterns

### Mobile Navigation
- Hamburger menu with slide-out sheet
- Bottom navigation bar (optional)
- Sticky header with minimal controls

### Tablet Navigation
- Collapsible sidebar (icon mode)
- Expandable on hover or click

### Desktop Navigation
- Full sidebar with labels
- Quick access to all sections

---

## Common Responsive Patterns

### Show/Hide Elements

```tsx
// Hide on mobile, show on desktop
<span className="hidden sm:inline">Full Label</span>
<span className="sm:hidden">Short</span>

// Show only on mobile
<div className="md:hidden">Mobile Only Content</div>

// Show only on desktop
<div className="hidden md:block">Desktop Only Content</div>
```

### Flexible Layouts

```tsx
// Stack on mobile, row on desktop
<div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
  <Component1 />
  <Component2 />
</div>

// Reverse order on mobile
<div className="flex flex-col-reverse sm:flex-row">
  <Sidebar className="order-2 sm:order-1" />
  <Main className="order-1 sm:order-2" />
</div>
```

### Image Responsiveness

```tsx
// Responsive images
<img
  src={imageSrc}
  alt={description}
  className="w-full h-auto max-w-md mx-auto"
/>

// Aspect ratio preservation
<div className="aspect-video w-full">
  <img className="object-cover w-full h-full" />
</div>
```

---

## Testing Checklist

### Mobile (375px - iPhone SE)
- [ ] No horizontal scroll
- [ ] All text readable without zoom
- [ ] Touch targets ≥ 44px
- [ ] Forms usable with keyboard
- [ ] Modals don't overflow
- [ ] Navigation accessible

### Tablet (768px - iPad)
- [ ] Sidebar collapses properly
- [ ] Grid layouts adjust
- [ ] Modals centered
- [ ] Tables scrollable or transformed

### Desktop (1024px+)
- [ ] Full sidebar visible
- [ ] Multi-column layouts work
- [ ] Hover states functional
- [ ] No wasted whitespace

---

## CSS Utilities

### Touch Manipulation

```css
/* Improves touch response on mobile */
.touch-manipulation {
  touch-action: manipulation;
}
```

### Safe Area Insets (for notched devices)

```css
/* Bottom navigation with safe area */
.safe-bottom {
  padding-bottom: env(safe-area-inset-bottom, 0);
}
```

### Viewport Height Fixes

```css
/* Fix for mobile browser chrome */
.min-h-screen-safe {
  min-height: 100dvh; /* Dynamic viewport height */
}
```

---

## Performance Considerations

1. **Lazy load images** below the fold
2. **Defer non-critical scripts** on mobile
3. **Optimize touch event handlers** (debounce scrolling)
4. **Reduce animations** with `prefers-reduced-motion`
5. **Use skeleton loaders** instead of spinners

```tsx
// Respect motion preferences
<div className="motion-safe:animate-fadeIn motion-reduce:animate-none">
  Content
</div>
```

---

## Common Issues & Fixes

### Issue: Form inputs zoom on iOS
**Fix:** Use `text-base` (16px) or larger font size

### Issue: 300ms tap delay
**Fix:** Use `touch-manipulation` CSS property

### Issue: Viewport height issues
**Fix:** Use `dvh` units or JavaScript viewport detection

### Issue: Keyboard covers form
**Fix:** Use `scrollIntoView` on input focus

```tsx
const handleFocus = (e: FocusEvent) => {
  setTimeout(() => {
    e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 300);
};
```

---

**Last Updated:** December 2025
**Testing Devices:** iPhone SE, iPhone 14, iPad, Samsung Galaxy S21
