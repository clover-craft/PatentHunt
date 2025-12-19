# PatentHunt.AI - Element ID Standards

This document defines the naming conventions for element IDs throughout the PatentHunt.AI application. Consistent ID naming enables reliable testing, analytics, and accessibility.

## ID Naming Convention

### Format
```
{section}-{component}-{element}-{identifier?}
```

### Rules
1. **All lowercase** with hyphens as separators
2. **No spaces, underscores, or camelCase**
3. **Descriptive but concise**
4. **Include page/section context** for clarity
5. **Dynamic IDs** should include a unique identifier (e.g., patent ID)

---

## Section Prefixes

| Prefix | Description | Example |
|--------|-------------|---------|
| `app-` | Application-level elements | `app-header`, `app-footer` |
| `sidebar-` | Sidebar navigation elements | `sidebar-nav-dashboard` |
| `breadcrumb-` | Breadcrumb navigation | `breadcrumb-home` |
| `wizard-` | Patent generation wizard | `wizard-step-1` |
| `dashboard-` | Dashboard page elements | `dashboard-metrics` |
| `patent-` | Patent-related elements | `patent-card-123` |
| `form-` | Form elements | `form-input-industry` |
| `modal-` | Modal/dialog elements | `modal-profile-edit` |
| `btn-` or `button-` | Button elements | `btn-generate`, `button-submit` |
| `input-` | Input fields | `input-problem-description` |
| `select-` | Select/dropdown elements | `select-industry` |
| `card-` | Card components | `card-patent-abc123` |
| `skeleton-` | Loading skeleton elements | `skeleton-patent-card` |
| `empty-state-` | Empty state components | `empty-state-patents` |
| `error-` | Error state elements | `error-state-retry` |
| `footer-` | Footer elements | `footer-link-register` |

---

## Component ID Patterns

### Navigation

```tsx
// Sidebar
id="sidebar-logo"
id="sidebar-nav-dashboard"
id="sidebar-nav-generate"
id="sidebar-action-logout"

// Header
id="app-header"
id="app-header-sidebar-trigger"
id="app-header-breadcrumbs"

// Breadcrumbs
id="breadcrumb-home"
id="breadcrumb-my-patents"
```

### Wizard Steps

```tsx
// Progress indicators
id="wizard-progress"
id="wizard-step-1"
id="wizard-step-2"
id="wizard-step-3"
id="wizard-step-4"

// Step content
id="wizard-step-1-content"
id="wizard-input-industry-custom"
id="wizard-btn-next"
id="wizard-btn-back"
id="wizard-btn-generate"

// Industry buttons (dynamic)
id="wizard-industry-artificial-intelligence-machine-learning"
id="wizard-industry-healthcare-medical-devices"
```

### Forms

```tsx
// Patent Generator Form
id="form-patent-generator"
id="input-industry"
id="input-subdomain"
id="input-problem"
id="select-numideas"
id="btn-generate"

// Profile Form
id="form-inventor-profile"
id="input-full-name"
id="input-address"
id="select-entity-status"
id="btn-save-profile"
```

### Cards

```tsx
// Patent cards (with unique ID)
id="card-patent-{patentId}"
id="card-patent-abc123"

// Static cards
id="card-metrics-total"
id="card-metrics-value"
id="card-job-posting-{jobId}"
```

### Modals

```tsx
id="modal-inventor-profile"
id="modal-inventor-profile-close"
id="modal-uspto-format"
id="modal-feedback"
```

### Tables

```tsx
id="table-patents"
id="table-row-{rowId}"
id="table-header-industry"
id="table-cell-{rowId}-{columnName}"
```

### Loading States

```tsx
id="skeleton-dashboard"
id="skeleton-dashboard-metrics"
id="skeleton-patent-card"
id="skeleton-table"
id="skeleton-page-loading"
```

### Empty States

```tsx
id="empty-state-patents"
id="empty-state-patents-action"
id="empty-state-patents-secondary-action"
id="empty-state-batch"
id="empty-state-compact"
```

### Footer

```tsx
id="app-footer"
id="footer-about"
id="footer-inventors"
id="footer-experts"
id="footer-legal"
id="footer-link-generate"
id="footer-link-register"
```

---

## Dynamic ID Examples

For elements that represent data entities, include the entity ID:

```tsx
// Patent card with ID
id={`card-patent-${patent.id}`}
// Result: id="card-patent-abc123-def456"

// Table row
id={`table-row-${rowIndex}`}
// Result: id="table-row-0"

// Accordion item
id={`accordion-industry-${industry.toLowerCase().replace(/\s+/g, '-')}`}
// Result: id="accordion-industry-healthcare"
```

---

## Data-testid vs ID

- Use `id` for unique element identification and accessibility
- Use `data-testid` for testing purposes when ID might change

```tsx
// For testing
<Button data-testid="btn-submit" id="form-btn-submit">
  Submit
</Button>
```

---

## Accessibility Considerations

1. **Form labels** should use `htmlFor` matching input `id`
2. **ARIA attributes** should reference element IDs
3. **Skip links** should target main content ID

```tsx
<label htmlFor="input-problem">Problem Description</label>
<textarea id="input-problem" aria-describedby="input-problem-hint" />
<span id="input-problem-hint">Describe the problem in detail</span>
```

---

## Checklist for New Components

When creating a new component, ensure:

- [ ] All interactive elements have unique IDs
- [ ] IDs follow the naming convention
- [ ] Dynamic IDs include entity identifiers
- [ ] Form elements have proper label associations
- [ ] Loading skeletons have IDs for debugging
- [ ] Empty states have action button IDs
- [ ] Modal elements have IDs for focus management

---

## Examples in Code

### Button with ID

```tsx
<Button
  id="dashboard-btn-generate-new"
  onClick={handleGenerate}
>
  Generate New Patent
</Button>
```

### Card with Dynamic ID

```tsx
<Card id={`dashboard-patent-card-${patent.id}`}>
  <CardHeader>
    <CardTitle id={`dashboard-patent-title-${patent.id}`}>
      {patent.title}
    </CardTitle>
  </CardHeader>
</Card>
```

### Form with IDs

```tsx
<Form id="form-patent-generator">
  <FormField
    name="industry"
    render={({ field }) => (
      <FormItem>
        <FormLabel htmlFor="input-industry">Industry</FormLabel>
        <FormControl>
          <Select id="input-industry" {...field}>
            {/* options */}
          </Select>
        </FormControl>
      </FormItem>
    )}
  />
</Form>
```

---

## Migration Guide

When updating existing components to follow these standards:

1. Search for elements without IDs
2. Add IDs following the naming convention
3. Update tests to use new IDs
4. Document any breaking changes

---

**Last Updated:** December 2025
**Maintained By:** PatentHunt.AI Development Team
