# @meditrack/api

> Centralized API layer with oRPC for type-safe communication between Electron main and renderer processes.

## Overview

This package provides a clear separation between client and server code:

- **`@meditrack/api/server`**: Server-side code for Electron main process
- **`@meditrack/api/client`**: Client-side code for Electron renderer process

## Structure

```
packages/api/
├── src/
│   ├── client/
│   │   └── index.ts              # Client factory & utilities
│   └── server/
│       ├── services/
│       │   ├── SystemService.ts  # Service implementations
│       │   └── index.ts          # Service exports
│       ├── router.ts             # oRPC router definition
│       ├── types.ts              # Shared types
│       └── index.ts              # Server exports
└── package.json
```

## Architecture

```mermaid
graph TB
    subgraph "Renderer Process"
        Client[Client<br/>@meditrack/api/client]
        React[React Components]
    end

    subgraph "Main Process"
        Server[Server<br/>@meditrack/api/server]
        Router[Router]
        Services[Services]
    end

    React -->|Import| Client
    Client -->|MessagePort IPC| Server
    Server -->|Uses| Router
    Router -->|Calls| Services

    style Client fill:#e3f2fd
    style Server fill:#fff3e0
    style Services fill:#e8f5e9
```

## Usage

### Server Side (Electron Main Process)

```typescript
import { router } from "@meditrack/api/server";
import { RPCServer } from "~/core/RPCServer";

// Initialize RPC server with the router
const rpcServer = new RPCServer(router);
rpcServer.start();
```

### Client Side (Renderer Process)

```typescript
import { createElectronClient } from "@meditrack/api/client";

// Create the client instance
export const orpc = createElectronClient();

// Use in React components
function MyComponent() {
  const query = useQuery(
    orpc.getSystemInfo.queryOptions({
      input: undefined,
    })
  );

  return <div>{query.data?.platform}</div>;
}
```

## Adding New Features

### 1. Create a Service

Create your service in `src/server/services/`:

```typescript
// src/server/services/FileService.ts
import type { IFileService } from "../types";

export class FileService implements IFileService {
  async readFile(path: string): Promise<string> {
    // Implementation using Node.js fs
    return fs.readFileSync(path, "utf-8");
  }
}
```

### 2. Define Types

Add types in `src/server/types.ts`:

```typescript
export interface IFileService {
  readFile(path: string): Promise<string>;
}
```

### 3. Export Service

Export from `src/server/services/index.ts`:

```typescript
export { FileService } from "./FileService";
```

### 4. Add to Router

Update `src/server/router.ts`:

```typescript
import { FileService } from "./services/FileService";

const fileService = new FileService();

export const router = os.router({
  // ... existing procedures
  readFile: os.handler((path: string) => fileService.readFile(path)),
});
```

### 5. Use in Client

The client automatically gets type-safe access:

```typescript
// Automatically typed!
const content = await orpc.readFile.call("/path/to/file.txt");

// Or with TanStack Query
const query = useQuery(
  orpc.readFile.queryOptions({
    input: "/path/to/file.txt",
  }),
);
```

## Benefits

### ✅ Clear Separation

- **Server code** (`/server`) only runs in main process
- **Client code** (`/client`) only runs in renderer process
- No confusion about where code executes

### ✅ Type Safety

- Single source of truth for API types
- Compile-time errors if API changes
- Full IntelliSense support

### ✅ No Path Issues

- No relative path imports
- Consistent imports across apps
- Works with monorepo structure

### ✅ Easy Testing

- Test services independently
- Mock services for router tests
- Integration tests via client

### ✅ Scalability

- Add services without touching client code
- Router automatically exposes new procedures
- Type-safe by default

## Package Exports

| Export                  | Purpose                       | Used By                   |
| ----------------------- | ----------------------------- | ------------------------- |
| `@meditrack/api/server` | Server-side router & services | Electron main process     |
| `@meditrack/api/client` | Client factory & utilities    | Electron renderer process |

## Dependencies

- `@orpc/server` - Server-side oRPC
- `@orpc/client` - Client-side oRPC
- `@orpc/tanstack-query` - TanStack Query integration

## Peer Dependencies

- `@tanstack/react-query` - Required for client-side usage

---

**Built with ❤️ for type-safe IPC communication**
