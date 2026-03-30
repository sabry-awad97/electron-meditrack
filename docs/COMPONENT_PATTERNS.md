# Component Architecture Patterns

This document outlines the component patterns and design system used in the PharmaCare application.

## Design System Overview

### Color Palette

- **Background**: `bg-[#0d1014]` - Dark background for cards, sidebar, and panels
- **Border**: `border-border` - Consistent border color across components
- **Accent Green**: `text-green-500`, `hover:text-green-400`, `bg-[rgba(0,229,160,0.1)]`
- **Warning Orange**: `text-orange-500`, `hover:text-orange-400`
- **Error Red**: `text-red-500`, `hover:text-red-400`
- **Info Blue**: `text-blue-500`, `hover:text-blue-400`
- **Purple**: `text-purple-500`, `hover:text-purple-400`
- **Muted Text**: `text-muted-foreground`

### Typography

- **Font Family**: Monospace (`font-mono`)
- **Compact Sizes**: `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]`
- **Letter Spacing**: `tracking-[0.3px]`, `tracking-[0.5px]`, `tracking-[2.5px]` for uppercase
- **Uppercase Labels**: `uppercase` with increased tracking

### Spacing

- **Compact Padding**: `px-2`, `px-3`, `py-1.5`, `py-2`
- **Gaps**: `gap-1`, `gap-1.5`, `gap-2`
- **Margins**: `mb-2`, `mb-3`, `mb-4`

## Compound Component Pattern

All major layout components follow the shadcn/ui compound component pattern for maximum flexibility and zero duplication.

### Pattern Structure

```typescript
// Main component with children
export function Component({ children }: ComponentProps) {
  return <div>{children}</div>;
}

// Sub-components
function ComponentLeft({ children }: ComponentLeftProps) {
  return <div>{children}</div>;
}

function ComponentRight({ children }: ComponentRightProps) {
  return <div>{children}</div>;
}

// Attach sub-components
Component.Left = ComponentLeft;
Component.Right = ComponentRight;

// Export for direct imports
export { ComponentLeft, ComponentRight };
```

### Usage Example

```tsx
<Component>
  <Component.Left>{/* Left content */}</Component.Left>
  <Component.Right>{/* Right content */}</Component.Right>
</Component>
```

## Page Component Pattern

The `Page` component is the root layout component for all routes.

### Structure

```tsx
<Page
  title="PharmaCare — Page Title · Status Info"
  statusBar={<StatusBar>...</StatusBar>}
>
  <Page.Left>
    <AppSidebar sections={[...]} />
  </Page.Left>

  <Page.Content>
    <PageHeader title="..." actions={<>...</>} />
    {/* Main content */}
  </Page.Content>

  <Page.Right>
    <StatsPanel title="..." stats={[...]} />
    {/* Right panel content */}
  </Page.Right>
</Page>
```

### Page Sub-Components

- **Page.Left**: Sidebar area (default width: `220px`)
- **Page.Content**: Main content area (flex-1, scrollable)
- **Page.Right**: Right panel (default width: `300px`)

### Page Props

```typescript
interface PageProps {
  title: string; // Window title bar text
  children: ReactNode; // Page layout sections
  statusBar?: ReactNode; // Optional status bar component
}
```

## StatusBar Component Pattern

Professional status bar similar to VS Code, positioned at the bottom of the page.

### Structure

```tsx
<StatusBar>
  <StatusBar.Left>
    <StatusBar.Item icon="💊" label="Module" />
    <StatusBar.Item icon="✓" label="Status" value={127} color="green" />
  </StatusBar.Left>

  <StatusBar.Right>
    <StatusBar.Item icon="⚡" label="System" color="green" />
  </StatusBar.Right>
</StatusBar>
```

### StatusBar.Item Props

```typescript
interface StatusBarItemProps {
  icon?: string; // Emoji or icon
  label: string; // Item label
  value?: string | number; // Optional value display
  onClick?: () => void; // Optional click handler
  color?: "default" | "green" | "orange" | "red" | "blue" | "purple";
  tooltip?: string; // Hover tooltip
}
```

### CVA Variants

```typescript
const statusBarItemVariants = cva("base-classes", {
  variants: {
    color: {
      default: "text-muted-foreground hover:text-foreground",
      green: "text-green-500 hover:text-green-400",
      orange: "text-orange-500 hover:text-orange-400",
      red: "text-red-500 hover:text-red-400",
      blue: "text-blue-500 hover:text-blue-400",
      purple: "text-purple-500 hover:text-purple-400",
    },
  },
  defaultVariants: {
    color: "default",
  },
});
```

## AppSidebar Component Pattern

Reusable sidebar with sections and navigation items.

### Structure

```tsx
<AppSidebar
  sections={[
    {
      title: "Modules",
      items: <MainNavigation />,
    },
    {
      title: "Tools",
      items: <ToolsNavigation />,
    },
    {
      title: "Custom Section",
      items: (
        <>
          <NavItem to="/path" icon="📦" label="Item" />
          <SidebarButton icon="⚙" label="Action" onClick={handler} />
        </>
      ),
    },
  ]}
/>
```

### NavItem Component

```tsx
<NavItem
  to="/path"
  icon="📦"
  label="Inventory"
  status="completed"
  statusLabel="1247"
/>
```

- Automatically highlights active route
- Shows "live" badge when active
- Uses green accent color for active state

## PageHeader Component Pattern

Consistent page headers with title and action buttons.

### Structure

```tsx
<PageHeader
  title="Page Title · Subtitle"
  actions={
    <>
      <PageHeaderAction variant="outline">Action 1</PageHeaderAction>
      <PageHeaderAction variant="default">+ Primary</PageHeaderAction>
    </>
  }
/>
```

## StatsPanel Component Pattern

Display statistics in the right panel.

### Structure

```tsx
<StatsPanel
  title="Today's Statistics"
  stats={[
    { value: 127, label: "Filled Rx", color: "green" },
    { value: 18, label: "Pending", color: "orange" },
    { value: 5, label: "Low Stock", color: "purple" },
    { value: "4.2m", label: "Avg Time" },
  ]}
/>
```

## ActivityLog Component Pattern

Display timestamped activity entries.

### Structure

```tsx
<ActivityLog
  entries={[
    {
      time: "14:22:01",
      type: "success",
      message: "Operation completed successfully",
    },
    {
      time: "14:22:03",
      type: "info",
      message: "Information message",
    },
    {
      time: "14:22:06",
      type: "warning",
      message: "Warning message",
    },
    {
      time: "14:22:08",
      type: "error",
      message: "Error message",
    },
  ]}
/>
```

## CVA (Class Variance Authority) Pattern

Use CVA for components with multiple style variants instead of inline conditionals.

### Benefits

- Type-safe variants with TypeScript inference
- Cleaner, more maintainable code
- Automatic variant composition
- Better IntelliSense support
- Consistent with shadcn/ui patterns

### Example

```typescript
import { cva, type VariantProps } from "class-variance-authority";

const componentVariants = cva(
  "base-classes-always-applied",
  {
    variants: {
      size: {
        sm: "text-sm px-2 py-1",
        md: "text-base px-4 py-2",
        lg: "text-lg px-6 py-3",
      },
      color: {
        default: "bg-gray-500",
        primary: "bg-blue-500",
        success: "bg-green-500",
      },
    },
    defaultVariants: {
      size: "md",
      color: "default",
    },
  }
);

interface ComponentProps extends VariantProps<typeof componentVariants> {
  children: ReactNode;
}

export function Component({ size, color, children }: ComponentProps) {
  return (
    <div className={componentVariants({ size, color })}>
      {children}
    </div>
  );
}
```

## Component Export Pattern

Always export both the compound component and its sub-components.

### In Component File

```typescript
// Component definition
export function Component({ children }: ComponentProps) {
  return <div>{children}</div>;
}

// Sub-components
function ComponentLeft({ children }: ComponentLeftProps) {
  return <div>{children}</div>;
}

function ComponentRight({ children }: ComponentRightProps) {
  return <div>{children}</div>;
}

// Attach to main component
Component.Left = ComponentLeft;
Component.Right = ComponentRight;

// Export sub-components for direct imports
export { ComponentLeft, ComponentRight };
```

### In index.ts

```typescript
export { Component, ComponentLeft, ComponentRight } from "./Component";
```

## Styling Guidelines

### Hover Effects

- Use green accent: `hover:border-green-500`, `hover:text-green-500`
- Subtle background: `hover:bg-[rgba(0,229,160,0.05)]`

### Borders

- Consistent border color: `border-border`
- Border separators: `border-r border-border last:border-r-0`

### Cards

- Background: `bg-[#0d1014]`
- Border: `border-border`
- Compact padding: `px-3 py-2`

### Buttons

- Monospace font: `font-mono`
- Small text: `text-[9px]`, `text-[10px]`
- Uppercase with tracking: `uppercase tracking-[0.5px]`
- Compact height: `h-6`, `h-8`

### Input Fields

- Dark background: `bg-[#0d1014]`
- Border: `border-border`
- Green focus ring: `focus-visible:ring-green-500`
- Monospace font: `font-mono text-[10px]`

## File Organization

```
apps/web/src/
├── components/
│   ├── layout/
│   │   ├── Page.tsx              # Main page layout
│   │   ├── StatusBar.tsx         # Status bar component
│   │   ├── AppSidebar.tsx        # Sidebar component
│   │   ├── MainNavigation.tsx    # Navigation components
│   │   ├── PageHeader.tsx        # Page header
│   │   ├── StatsPanel.tsx        # Statistics panel
│   │   ├── ActivityLog.tsx       # Activity log
│   │   ├── InventoryFilters.tsx  # Inventory filters
│   │   └── index.ts              # Barrel exports
│   └── ui/                       # shadcn/ui components
├── routes/
│   ├── index.tsx                 # Prescriptions page
│   ├── pos.tsx                   # Point of Sale page
│   └── inventory.tsx             # Inventory page
```

## Best Practices

1. **Zero Duplication**: Use compound components and reusable layout components
2. **Type Safety**: Use TypeScript interfaces and CVA for variants
3. **Consistent Styling**: Follow the design system color palette and spacing
4. **Compact Design**: Desktop-optimized with small fonts and tight spacing
5. **Monospace Typography**: Use `font-mono` for technical/data displays
6. **Green Accent**: Primary interactive color is green (`#00e5a0`)
7. **Dark Theme**: All components use dark backgrounds (`#0d1014`)
8. **Compound Components**: Follow shadcn/ui pattern with `Component.SubComponent`
9. **CVA for Variants**: Use class-variance-authority instead of inline conditionals
10. **Proper Exports**: Export both compound and sub-components in index.ts

## Example: Creating a New Layout Component

```typescript
// components/layout/NewComponent.tsx
import { type ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";

// Define variants with CVA
const newComponentVariants = cva(
  "base-classes",
  {
    variants: {
      variant: {
        default: "variant-default-classes",
        special: "variant-special-classes",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

// Main component props
interface NewComponentProps extends VariantProps<typeof newComponentVariants> {
  children: ReactNode;
}

// Main component
export function NewComponent({ variant, children }: NewComponentProps) {
  return (
    <div className={newComponentVariants({ variant })}>
      {children}
    </div>
  );
}

// Sub-component
interface NewComponentSectionProps {
  children: ReactNode;
}

function NewComponentSection({ children }: NewComponentSectionProps) {
  return <div className="section-classes">{children}</div>;
}

// Attach sub-components
NewComponent.Section = NewComponentSection;

// Export sub-components
export { NewComponentSection };
```

```typescript
// components/layout/index.ts
export { NewComponent, NewComponentSection } from "./NewComponent";
```

```tsx
// Usage in route
import { NewComponent } from "@/components/layout";

<NewComponent variant="special">
  <NewComponent.Section>Content here</NewComponent.Section>
</NewComponent>;
```

## Summary

This pattern ensures:

- **Consistency**: All components follow the same structure
- **Maintainability**: Easy to update and extend
- **Type Safety**: Full TypeScript support with CVA
- **Reusability**: Zero code duplication across pages
- **Flexibility**: Compound components allow custom layouts
- **Professional**: Follows industry best practices (shadcn/ui pattern)
