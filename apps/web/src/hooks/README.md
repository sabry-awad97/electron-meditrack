# Custom Hooks Documentation

## Intersection Observer Hooks

Professional React hooks for handling scroll-based reveal animations using the Intersection Observer API.

---

## `useIntersectionObserver`

A low-level hook for observing a single element's intersection with the viewport.

### Features

- Type-safe with TypeScript generics
- Automatic cleanup on unmount
- Optional freeze once visible
- Custom callback support
- Full IntersectionObserver options

### Usage

```tsx
import { useIntersectionObserver } from "@/hooks";

function MyComponent() {
  const [ref, isVisible] = useIntersectionObserver<HTMLDivElement>({
    threshold: 0.5,
    rootMargin: "0px",
    freezeOnceVisible: true,
    onChange: (entry) => {
      console.log("Intersection changed:", entry.isIntersecting);
    },
  });

  return (
    <div ref={ref} className={isVisible ? "visible" : ""}>
      Content will be observed
    </div>
  );
}
```

### Parameters

| Option              | Type                                         | Default     | Description                                 |
| ------------------- | -------------------------------------------- | ----------- | ------------------------------------------- |
| `threshold`         | `number \| number[]`                         | `0.1`       | Percentage of element visibility to trigger |
| `root`              | `Element \| null`                            | `null`      | Root element for intersection               |
| `rootMargin`        | `string`                                     | `'0px'`     | Margin around root element                  |
| `freezeOnceVisible` | `boolean`                                    | `true`      | Stop observing after first intersection     |
| `onChange`          | `(entry: IntersectionObserverEntry) => void` | `undefined` | Callback on intersection change             |

### Returns

`[RefObject<T>, boolean]` - A tuple containing:

1. `ref` - React ref to attach to the element
2. `isVisible` - Boolean indicating if element is currently visible

---

## `useRevealOnScroll`

A high-level hook for batch observing multiple elements with a CSS selector.

### Features

- Observes all elements matching a selector
- Automatic cleanup
- Adds 'visible' class on intersection
- Perfect for page-wide reveal animations

### Usage

```tsx
import { useRevealOnScroll } from "@/hooks";

function MyPage() {
  // Observe all elements with class 'reveal'
  useRevealOnScroll({ threshold: 0.1 });

  return (
    <div>
      <section className="reveal">Section 1</section>
      <section className="reveal">Section 2</section>
      <section className="reveal">Section 3</section>
    </div>
  );
}
```

### Parameters

| Option       | Type     | Default     | Description                                 |
| ------------ | -------- | ----------- | ------------------------------------------- |
| `threshold`  | `number` | `0.1`       | Percentage of element visibility to trigger |
| `rootMargin` | `string` | `'0px'`     | Margin around root element                  |
| `selector`   | `string` | `'.reveal'` | CSS selector for elements to observe        |

---

## `RevealSection` Component

A wrapper component that uses `useIntersectionObserver` internally.

### Usage

```tsx
import { RevealSection } from "@/components/RevealSection";

function MyPage() {
  return (
    <>
      <RevealSection className="section">
        <h2>This section will reveal on scroll</h2>
        <p>Content here...</p>
      </RevealSection>

      <RevealSection threshold={0.5} rootMargin="100px">
        <h2>Custom threshold and margin</h2>
        <p>More content...</p>
      </RevealSection>
    </>
  );
}
```

---

## CSS Requirements

Add these styles to your CSS for the reveal animation:

```css
.reveal {
  opacity: 0;
  transform: translateY(16px);
  transition:
    opacity 0.6s ease,
    transform 0.6s ease;
}

.reveal.visible {
  opacity: 1;
  transform: translateY(0);
}
```

---

## When to Use Which?

### Use `useIntersectionObserver` when:

- You need fine-grained control over a single element
- You need access to the visibility state in your component logic
- You want to trigger side effects on intersection
- You're building reusable components

### Use `useRevealOnScroll` when:

- You have many elements to observe with the same behavior
- You want a simple, declarative API
- You're implementing page-wide reveal animations
- You don't need individual element state

### Use `RevealSection` when:

- You want a component-based approach
- You're building a page with multiple sections
- You want consistent reveal behavior across sections
- You prefer composition over hooks

---

## Performance Considerations

1. **Batch Observations**: `useRevealOnScroll` is more efficient for multiple elements
2. **Cleanup**: All hooks properly disconnect observers on unmount
3. **Freeze Once Visible**: Enabled by default to stop observing after reveal
4. **Threshold**: Lower values (0.1) trigger earlier, higher values (0.5+) wait for more visibility

---

## Browser Support

Intersection Observer is supported in all modern browsers. For older browsers, consider using a polyfill:

```bash
npm install intersection-observer
```

```tsx
// In your app entry point
import "intersection-observer";
```
