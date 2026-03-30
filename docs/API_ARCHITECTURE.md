# API Architecture

This document describes the API architecture for PharmaCare, showing how data flows from the Electron backend through oRPC to React components.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     React Components                         │
│  (apps/web/src/components & routes)                         │
│                                                              │
│  - CustomerSelector.tsx                                      │
│  - ProductSearch.tsx                                         │
│  - pos.tsx                                                   │
└──────────────────┬──────────────────────────────────────────┘
                   │ uses hooks
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                   React Query Hooks                          │
│  (packages/hooks/src)                                        │
│                                                              │
│  - useCustomers()                                            │
│  - useProducts()                                             │
│  - useWindowControl()                                        │
│  - useSystemInfo()                                           │
└──────────────────┬──────────────────────────────────────────┘
                   │ calls oRPC client
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                    oRPC Client                               │
│  (packages/api/src/client)                                   │
│                                                              │
│  - Type-safe IPC communication                               │
│  - MessagePort-based transport                               │
└──────────────────┬──────────────────────────────────────────┘
                   │ IPC
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                    oRPC Server                               │
│  (packages/api/src/server)                                   │
│                                                              │
│  - Router with type-safe routes                              │
│  - Input/output validation with Zod                          │
└──────────────────┬──────────────────────────────────────────┘
                   │ calls services
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                      Services                                │
│  (packages/api/src/server/services)                          │
│                                                              │
│  - CustomerService (mock data)                               │
│  - ProductService (mock data)                                │
│  - WindowService (Electron APIs)                             │
│  - SystemService (Node.js APIs)                              │
└──────────────────┬──────────────────────────────────────────┘
                   │ will use
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                     Database                                 │
│  (packages/db - Future Integration)                          │
│                                                              │
│  - Prisma ORM                                                │
│  - SQLite database                                           │
└─────────────────────────────────────────────────────────────┘
```

## Package Structure

### 1. Schema Package (`packages/schema`)

Defines all data types and validation schemas using Zod.

**Files:**

- `customer.ts` - Customer types and schemas
- `product.ts` - Product types and schemas
- `window.ts` - Window control types
- `system.ts` - System info types

**Example:**

```typescript
export const customerSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  email: z.string(),
  lastVisit: z.string(),
  totalPurchases: z.number(),
  loyaltyPoints: z.number(),
});

export type Customer = z.infer<typeof customerSchema>;
```

### 2. API Package (`packages/api`)

Provides oRPC client and server implementations.

#### Server (`packages/api/src/server`)

**Router (`router.ts`):**

```typescript
export const router = os.router({
  // Customer routes
  getCustomers: os
    .input(customerSearchParamsSchema.nullable())
    .output(customerListSchema)
    .handler(({ input }) => customerService.getCustomers(input)),

  // Product routes
  getProducts: os
    .input(productSearchParamsSchema.nullable())
    .output(productListSchema)
    .handler(({ input }) => productService.getProducts(input)),
});
```

**Services:**

- `CustomerService.ts` - Customer data operations (currently mock data)
- `ProductService.ts` - Product data operations (currently mock data)
- `WindowService.ts` - Window control operations
- `SystemService.ts` - System information

#### Client (`packages/api/src/client`)

Creates type-safe client for renderer process:

```typescript
export function createElectronClient() {
  const { port1: clientPort, port2: serverPort } = new MessageChannel();
  window.postMessage("start-orpc-client", "*", [serverPort]);
  const link = new RPCLink({ port: clientPort });
  clientPort.start();
  const client = createORPCClient(link);
  return createTanstackQueryUtils(client);
}
```

### 3. Hooks Package (`packages/hooks`)

React Query hooks for components.

**Available Hooks:**

#### `useCustomers(params?)`

```typescript
const { data: customers, isLoading } = useCustomers();
const { data: filtered } = useCustomers({ query: "John" });
```

#### `useProducts(params?)`

```typescript
const { data: products, isLoading } = useProducts();
const { data: filtered } = useProducts({
  query: "Aspirin",
  category: "Pain Relief",
});
```

#### `useWindowControl()`

```typescript
const windowControl = useWindowControl();
windowControl.mutate("close");
```

## Data Flow Example

### Fetching Customers

1. **Component** calls hook:

   ```tsx
   const { data: customers } = useCustomers({ query: "Sarah" });
   ```

2. **Hook** makes oRPC query:

   ```typescript
   useQuery({
     queryKey: ["customers", { query: "Sarah" }],
     queryFn: () => orpc.getCustomers.query({ query: "Sarah" }),
   });
   ```

3. **oRPC Client** sends IPC message to main process

4. **oRPC Server** validates input and routes to service:

   ```typescript
   getCustomers: os.input(customerSearchParamsSchema.nullable())
     .output(customerListSchema)
     .handler(({ input }) => customerService.getCustomers(input));
   ```

5. **Service** processes request:

   ```typescript
   getCustomers(params?: CustomerSearchParams): Customer[] {
     const query = params?.query?.toLowerCase();
     return mockCustomers.filter(customer =>
       customer.name.toLowerCase().includes(query) ||
       customer.id.toLowerCase().includes(query) ||
       // ... more filters
     );
   }
   ```

6. **Response** flows back through the same chain with type safety

## Type Safety

Every layer is fully typed:

```typescript
// Schema defines the type
export type Customer = z.infer<typeof customerSchema>;

// Service returns typed data
getCustomers(params?: CustomerSearchParams): Customer[]

// Router validates and types
.output(customerListSchema)

// Hook returns typed data
useCustomers(): UseQueryResult<Customer[], Error>

// Component receives typed data
const { data: customers } = useCustomers();
// customers is Customer[] | undefined
```

## Mock Data Location

All mock data is now centralized in the backend services:

- **Customer mock data**: `packages/api/src/server/services/CustomerService.ts`
- **Product mock data**: `packages/api/src/server/services/ProductService.ts`

This makes it easy to replace with real database queries later.

## Future Database Integration

When integrating with the database:

1. Update services to use Prisma client instead of mock data:

   ```typescript
   // Before (mock)
   getCustomers(params?: CustomerSearchParams): Customer[] {
     return mockCustomers.filter(...);
   }

   // After (database)
   async getCustomers(params?: CustomerSearchParams): Promise<Customer[]> {
     return await prisma.customer.findMany({
       where: {
         OR: [
           { name: { contains: params?.query } },
           { email: { contains: params?.query } },
         ]
       }
     });
   }
   ```

2. Update router handlers to be async:

   ```typescript
   getCustomers: os.input(customerSearchParamsSchema.nullable())
     .output(customerListSchema)
     .handler(async ({ input }) => await customerService.getCustomers(input));
   ```

3. No changes needed in hooks or components - they already handle async operations!

## Benefits of This Architecture

1. **Type Safety**: End-to-end type safety from database to UI
2. **Validation**: Automatic input/output validation with Zod
3. **Separation of Concerns**: Clear boundaries between layers
4. **Testability**: Each layer can be tested independently
5. **Maintainability**: Changes in one layer don't affect others
6. **Performance**: React Query handles caching and refetching
7. **Developer Experience**: IntelliSense works everywhere
8. **Future-Proof**: Easy to swap mock data for real database

## Adding New Endpoints

To add a new endpoint:

1. **Define schema** in `packages/schema/src/`:

   ```typescript
   export const myDataSchema = z.object({
     id: z.string(),
     name: z.string(),
   });
   export type MyData = z.infer<typeof myDataSchema>;
   ```

2. **Create service** in `packages/api/src/server/services/`:

   ```typescript
   export class MyDataService {
     getMyData(): MyData[] {
       return mockData;
     }
   }
   ```

3. **Add route** in `packages/api/src/server/router.ts`:

   ```typescript
   getMyData: os.output(z.array(myDataSchema)).handler(() =>
     myDataService.getMyData(),
   );
   ```

4. **Create hook** in `packages/hooks/src/`:

   ```typescript
   export function useMyData() {
     return useQuery({
       queryKey: ["myData"],
       queryFn: () => orpc.getMyData.query(),
     });
   }
   ```

5. **Use in component**:
   ```tsx
   const { data } = useMyData();
   ```

That's it! Full type safety and validation automatically.
