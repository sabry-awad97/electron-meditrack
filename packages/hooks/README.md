# @meditrack/hooks

> Consolidated React hooks for API interactions using TanStack Query

## Overview

This package provides type-safe React hooks for all API operations in the WebHarvest application. All hooks are built on top of TanStack Query and oRPC for full type safety.

## Installation

This is a workspace package and is automatically available in the monorepo.

```bash
# In your app's package.json
{
  "dependencies": {
    "@meditrack/hooks": "workspace:*"
  }
}
```

## Available Hooks

### Query Hooks

#### `useSystemInfo()`

Fetches system information (platform, architecture, Node.js version).

```tsx
import { useSystemInfo } from "@meditrack/hooks";

function MyComponent() {
  const { data, isLoading, error } = useSystemInfo();

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <p>Platform: {data.platform}</p>
      <p>Architecture: {data.arch}</p>
      <p>Version: {data.version}</p>
    </div>
  );
}
```

#### `usePing()`

Pings the server to check connectivity.

```tsx
import { usePing } from "@meditrack/hooks";

function StatusIndicator() {
  const { data, isLoading } = usePing();

  return (
    <div>
      {isLoading
        ? "Checking..."
        : data === "pong"
          ? "✓ Connected"
          : "✗ Disconnected"}
    </div>
  );
}
```

#### `useCustomers(params?)`

Fetches customers with optional search filtering.

```tsx
import { useCustomers } from "@meditrack/hooks";

function CustomerList() {
  // Fetch all customers
  const { data: customers, isLoading } = useCustomers();

  // Or with search filter
  const { data: filtered } = useCustomers({ query: "John" });

  if (isLoading) return <div>Loading customers...</div>;

  return (
    <ul>
      {customers?.map((customer) => (
        <li key={customer.id}>
          {customer.name} - {customer.email}
        </li>
      ))}
    </ul>
  );
}
```

**Parameters:**

- `params` (optional):
  - `query` - Search by name, ID, phone, or email

**Returns:** `Customer[]`

#### `useProducts(params?)`

Fetches products with optional search and category filtering.

```tsx
import { useProducts } from "@meditrack/hooks";

function ProductList() {
  // Fetch all products
  const { data: products, isLoading } = useProducts();

  // Or with filters
  const { data: filtered } = useProducts({
    query: "Aspirin",
    category: "Pain Relief",
  });

  if (isLoading) return <div>Loading products...</div>;

  return (
    <ul>
      {products?.map((product) => (
        <li key={product.id}>
          {product.name} - ${product.price}
        </li>
      ))}
    </ul>
  );
}
```

**Parameters:**

- `params` (optional):
  - `query` - Search by name, NDC, barcode, or manufacturer
  - `category` - Filter by product category

**Returns:** `Product[]`

### Mutation Hooks

#### `useWindowControl()`

Controls window actions (minimize, maximize, close).

```tsx
import { useWindowControl } from "@meditrack/hooks";

function WindowControls() {
  const windowControl = useWindowControl();

  return (
    <div>
      <button onClick={() => windowControl.mutate("minimize")}>Minimize</button>
      <button onClick={() => windowControl.mutate("maximize")}>Maximize</button>
      <button onClick={() => windowControl.mutate("close")}>Close</button>
    </div>
  );
}
```

## Hook Patterns

### Query Hooks

Query hooks use TanStack Query's `useQuery` and return:

- `data` - The fetched data
- `isLoading` - Loading state
- `error` - Error object if request failed
- `refetch` - Function to manually refetch
- And all other TanStack Query properties

### Mutation Hooks

Mutation hooks use TanStack Query's `useMutation` and return:

- `mutate` - Function to trigger the mutation
- `mutateAsync` - Async version of mutate
- `isPending` - Loading state
- `isSuccess` - Success state
- `error` - Error object if mutation failed
- And all other TanStack Query properties

## Type Safety

All hooks are fully typed using TypeScript and Zod schemas from `@meditrack/schema`. This ensures:

- Compile-time type checking
- Runtime validation
- IntelliSense support
- Automatic type inference

## Error Handling

All hooks include built-in error handling:

```tsx
import { useSystemInfo } from "@meditrack/hooks";

function MyComponent() {
  const { data, error, isError } = useSystemInfo();

  if (isError) {
    // Error is typed as Error
    console.error("Failed to fetch system info:", error.message);
    return <ErrorDisplay error={error} />;
  }

  return <div>{data.platform}</div>;
}
```

## Best Practices

### 1. Use hooks at component level

```tsx
// ✅ Good
function MyComponent() {
  const systemInfo = useSystemInfo();
  return <div>{systemInfo.data?.platform}</div>;
}

// ❌ Bad - Don't call hooks conditionally
function MyComponent({ shouldFetch }) {
  if (shouldFetch) {
    const systemInfo = useSystemInfo(); // Error!
  }
}
```

### 2. Handle loading and error states

```tsx
function MyComponent() {
  const { data, isLoading, error } = useSystemInfo();

  if (isLoading) return <Spinner />;
  if (error) return <ErrorMessage error={error} />;
  if (!data) return null;

  return <div>{data.platform}</div>;
}
```

### 3. Use mutation callbacks

```tsx
function MyComponent() {
  const windowControl = useWindowControl();

  const handleClose = () => {
    windowControl.mutate("close", {
      onSuccess: (data) => {
        console.log("Window closed successfully", data);
      },
      onError: (error) => {
        console.error("Failed to close window", error);
      },
    });
  };

  return <button onClick={handleClose}>Close</button>;
}
```

## Adding New Hooks

To add a new hook:

1. Create a new file in `src/` (e.g., `useMyFeature.ts`)
2. Implement the hook using `useQuery` or `useMutation`
3. Export it from `src/index.ts`
4. Update this README

Example:

```typescript
// src/useMyFeature.ts
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@meditrack/api/client";

export function useMyFeature() {
  return useQuery(
    orpc.myFeature.queryOptions({
      input: undefined,
    }),
  );
}
```

## Dependencies

- `@tanstack/react-query` - Data fetching and caching
- `@meditrack/api` - oRPC client
- `@meditrack/schema` - Type definitions
- `react` - React library

---

**Built with ❤️ for type-safe API interactions**
