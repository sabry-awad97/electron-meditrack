# @meditrack/schema

> Centralized Zod schemas for validation and type inference across the application.

## Overview

This package provides a single source of truth for all data schemas used throughout the application. By centralizing schemas, we ensure consistency, type safety, and easy validation across client and server boundaries.

## Structure

```
packages/schema/
├── src/
│   ├── system.ts       # System-related schemas
│   └── index.ts        # Main exports
└── package.json
```

## Benefits

```mermaid
mindmap
  root((Schema Package))
    Type Safety
      Single source of truth
      Compile-time checks
      IntelliSense support
    Validation
      Runtime validation
      Input sanitization
      Error messages
    Consistency
      Shared across packages
      No duplication
      Easy updates
    Documentation
      Self-documenting
      Clear contracts
      API documentation
```

## Usage

### Basic Import

```typescript
import { systemInfoSchema, type SystemInfo } from "@meditrack/schema";

// Validate data
const result = systemInfoSchema.safeParse(data);

if (result.success) {
  const systemInfo: SystemInfo = result.data;
}
```

### With oRPC

```typescript
import { os } from "@orpc/server";
import { systemInfoSchema } from "@meditrack/schema";

// Use schema for input validation
export const router = os.router({
  getSystemInfo: os.output(systemInfoSchema).handler(() => ({
    platform: process.platform,
    arch: process.arch,
    version: process.version,
  })),
});
```

### Type Inference

```typescript
import type { SystemInfo } from "@meditrack/schema";

// TypeScript automatically knows the shape
function processSystemInfo(info: SystemInfo) {
  console.log(info.platform); // ✅ Type-safe
  console.log(info.invalid); // ❌ Compile error
}
```

## Available Schemas

### System Schemas

Located in `@meditrack/schema/system`:

| Schema               | Type           | Description                                  |
| -------------------- | -------------- | -------------------------------------------- |
| `systemInfoSchema`   | `SystemInfo`   | System information (platform, arch, version) |
| `pingResponseSchema` | `PingResponse` | Ping response validation                     |

## Adding New Schemas

### 1. Create Schema File

Create a new file in `src/` for your domain:

```typescript
// src/user.ts
import { z } from "zod";

export const userSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  email: z.string().email(),
  createdAt: z.date(),
});

export type User = z.infer<typeof userSchema>;
```

### 2. Export from Index

Add to `src/index.ts`:

```typescript
export * from "./user";
```

### 3. Update Package Exports

Add to `package.json` exports (optional, for direct imports):

```json
{
  "exports": {
    ".": "./src/index.ts",
    "./system": "./src/system.ts",
    "./user": "./src/user.ts"
  }
}
```

### 4. Use in Your Code

```typescript
import { userSchema, type User } from "@meditrack/schema";

// Validate
const user = userSchema.parse(data);

// Use in oRPC
const createUser = os.input(userSchema).handler((input: User) => {
  // input is fully typed!
});
```

## Best Practices

### ✅ Do's

- **Use descriptive names**: `userProfileSchema`, not `schema1`
- **Group related schemas**: Keep user-related schemas in `user.ts`
- **Export types**: Always export inferred types
- **Add descriptions**: Use `.describe()` for better error messages
- **Validate at boundaries**: Validate data entering/leaving your system

```typescript
export const emailSchema = z.string().email().describe("Valid email address");
```

### ❌ Don'ts

- **Don't duplicate schemas**: Reuse existing schemas
- **Don't skip validation**: Always validate external data
- **Don't use `any`**: Let Zod infer types
- **Don't forget to export**: Export both schema and type

## Common Patterns

### Nested Schemas

```typescript
const addressSchema = z.object({
  street: z.string(),
  city: z.string(),
  zipCode: z.string(),
});

const userSchema = z.object({
  name: z.string(),
  address: addressSchema, // Reuse schema
});
```

### Optional Fields

```typescript
const userSchema = z.object({
  name: z.string(),
  nickname: z.string().nullable(),
  age: z.number().nullable(),
});
```

### Arrays

```typescript
const usersSchema = z.array(userSchema);
const tagsSchema = z.array(z.string());
```

### Unions

```typescript
const statusSchema = z.union([
  z.literal("active"),
  z.literal("inactive"),
  z.literal("pending"),
]);

// Or use enum
const statusSchema = z.enum(["active", "inactive", "pending"]);
```

### Transformations

```typescript
const dateSchema = z.string().transform((str) => new Date(str));

const trimmedStringSchema = z.string().transform((str) => str.trim());
```

### Refinements

```typescript
const passwordSchema = z
  .string()
  .min(8)
  .refine((pwd) => /[A-Z]/.test(pwd), {
    message: "Password must contain uppercase letter",
  });
```

## Integration Examples

### With API Package

```typescript
// In @meditrack/api
import { systemInfoSchema } from "@meditrack/schema";

export const router = os.router({
  getSystemInfo: os.output(systemInfoSchema).handler(() => getSystemInfo()),
});
```

### With React Forms

```typescript
import { userSchema } from "@meditrack/schema";
import { zodResolver } from "@hookform/resolvers/zod";

function UserForm() {
  const form = useForm({
    resolver: zodResolver(userSchema),
  });
}
```

### With API Validation

```typescript
import { userSchema } from "@meditrack/schema";

async function createUser(data: unknown) {
  // Validate before processing
  const validatedData = userSchema.parse(data);

  // Now safely use validatedData
  return await db.users.create(validatedData);
}
```

## Testing

```typescript
import { describe, it, expect } from "bun:test";
import { systemInfoSchema } from "@meditrack/schema";

describe("systemInfoSchema", () => {
  it("should validate correct data", () => {
    const result = systemInfoSchema.safeParse({
      platform: "win32",
      arch: "x64",
      version: "v20.0.0",
    });

    expect(result.success).toBe(true);
  });

  it("should reject invalid data", () => {
    const result = systemInfoSchema.safeParse({
      platform: 123, // Invalid type
    });

    expect(result.success).toBe(false);
  });
});
```

## Dependencies

- `zod` - Schema validation library

---

**Built with ❤️ for type-safe validation**
