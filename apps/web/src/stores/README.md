# Zustand Stores

This directory contains Zustand stores for client-side state management.

## Philosophy

We use a hybrid approach that combines the strengths of both Zustand and TanStack Query:

- **TanStack Query**: Handles all API calls, caching, and server state
- **Zustand**: Stores derived/computed state for easy component access

This keeps logic simple and avoids complex patterns.

## Auth Store (`useAuthStore`)

### Purpose
Stores the current session for easy access across components.

### State
```typescript
{
  session: Session | null;  // Current user session
  token: string | null;      // JWT token
}
```

### Actions
```typescript
setSession(session, token)  // Update session (after login/quick switch)
clearSession()              // Clear session (after logout)
```

### Usage Pattern

#### In Route Loaders (beforeLoad)
```typescript
// _app/route.tsx
const session = await validateSession(token);
useAuthStore.getState().setSession(session, token);
```

#### In Components
```typescript
// Any component
const { session } = useAuthStore();
const currentBranchId = session?.branc