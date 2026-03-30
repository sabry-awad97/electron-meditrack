# Caller-Optimized Authentication Interface Design

## Design Philosophy

**Optimize for the 90% case**: Make `login` and `validateSession` one-liners with zero configuration.

## 1. TypeScript Interface Signature

```typescript
// ============================================================================
// Core Auth Interface - Optimized for Common Cases
// ============================================================================

interface AuthResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: AuthError;
}

interface LoginResult {
  token: string;
  user: {
    id: string;
    username: string;
    branchId: string;
    permissions: string[];
  };
  expiresAt: Date;
}

interface SessionData {
  userId: string;
  username: string;
  branchId: string;
  permissions: string[];
  sessionId: string;
}

type AuthError =
  | { code: "INVALID_CREDENTIALS"; message: string }
  | { code: "SESSION_EXPIRED"; message: string }
  | { code: "INSUFFICIENT_PERMISSIONS"; message: string }
  | { code: "ACCOUNT_LOCKED"; message: string }
  | { code: "INTERNAL_ERROR"; message: string };

// ============================================================================
// Main Auth Class - Fluent API with Sensible Defaults
// ============================================================================

class Auth {
  // -------------------------------------------------------------------------
  // COMMON CASES (90% of usage) - Zero configuration required
  // -------------------------------------------------------------------------

  /**
   * Login with username/password - Returns JWT token
   * @example await auth.login('john', 'password123')
   */
  login(username: string, password: string): Promise<AuthResult<LoginResult>>;

  /**
   * Validate JWT token and return session data
   * @example await auth.validate(req.headers.authorization)
   */
  validate(token: string): Promise<AuthResult<SessionData>>;

  // -------------------------------------------------------------------------
  // LESS COMMON CASES - Still simple, but with options
  // -------------------------------------------------------------------------

  /**
   * Logout - Invalidates session
   * @example await auth.logout(token)
   */
  logout(token: string): Promise<AuthResult<void>>;

  /**
   * Change password - Requires current password
   * @example await auth.changePassword(userId, oldPass, newPass)
   */
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<AuthResult<void>>;

  /**
   * Set PIN for quick access
   * @example await auth.setPin(userId, '1234')
   */
  setPin(userId: string, pin: string): Promise<AuthResult<void>>;

  /**
   * Quick switch between branches (uses PIN)
   * @example await auth.quickSwitch(token, newBranchId, '1234')
   */
  quickSwitch(
    token: string,
    branchId: string,
    pin: string,
  ): Promise<AuthResult<LoginResult>>;

  /**
   * Get user permissions (cached from session)
   * @example await auth.permissions(token)
   */
  permissions(token: string): Promise<AuthResult<string[]>>;

  // -------------------------------------------------------------------------
  // ADVANCED CASES - Fluent builder for complex scenarios
  // -------------------------------------------------------------------------

  /**
   * Advanced login with options (MFA, device tracking, custom expiry)
   * @example
   * await auth.advanced()
   *   .login('john', 'password123')
   *   .withMFA('123456')
   *   .withDevice('Chrome/Windows')
   *   .expiresIn('7d')
   *   .execute()
   */
  advanced(): AuthBuilder;
}

// ============================================================================
// Advanced Builder (for <10% of cases)
// ============================================================================

interface AuthBuilder {
  login(username: string, password: string): LoginBuilder;
  validate(token: string): ValidateBuilder;
}

interface LoginBuilder {
  withMFA(code: string): this;
  withDevice(deviceInfo: string): this;
  expiresIn(duration: string): this;
  rememberMe(remember: boolean): this;
  execute(): Promise<AuthResult<LoginResult>>;
}

interface ValidateBuilder {
  requirePermissions(...perms: string[]): this;
  refreshIfExpiring(threshold: string): this;
  execute(): Promise<AuthResult<SessionData>>;
}

// ============================================================================
// Factory Function - Single Entry Point
// ============================================================================

/**
 * Create auth instance with automatic dependency injection
 * @example const auth = createAuth() // Uses defaults from environment
 */
function createAuth(options?: {
  jwtSecret?: string;
  tokenExpiry?: string;
  bcryptRounds?: number;
  prisma?: PrismaClient;
}): Auth;
```

## 2. Usage Examples - Common Cases

### Example 1: Login (authRouter) - One Liner

```typescript
// apps/electron/src/routes/authRouter.ts

import { createAuth } from "@/modules/auth";

const auth = createAuth(); // Auto-configured from environment

router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  // ONE LINER - No config needed
  const result = await auth.login(username, password);

  if (result.success) {
    res.json({ token: result.data.token, user: result.data.user });
  } else {
    res.status(401).json({ error: result.error });
  }
});
```

### Example 2: Validate Session (middleware) - One Liner

```typescript
// apps/electron/src/middleware/authed.ts

import { createAuth } from "@/modules/auth";

const auth = createAuth();

export const authed = async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  // ONE LINER - Returns full session data
  const result = await auth.validate(token);

  if (result.success) {
    req.user = result.data; // Attach to request
    next();
  } else {
    res.status(401).json({ error: result.error });
  }
};
```

### Example 3: Logout

```typescript
router.post("/logout", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  const result = await auth.logout(token);

  res.json({ success: result.success });
});
```

### Example 4: Change Password

```typescript
router.post("/change-password", authed, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const result = await auth.changePassword(
    req.user.userId,
    currentPassword,
    newPassword,
  );

  res.json({ success: result.success, error: result.error });
});
```

### Example 5: Quick Switch (with PIN)

```typescript
router.post("/quick-switch", async (req, res) => {
  const { token, branchId, pin } = req.body;

  const result = await auth.quickSwitch(token, branchId, pin);

  if (result.success) {
    res.json({ token: result.data.token, user: result.data.user });
  } else {
    res.status(401).json({ error: result.error });
  }
});
```

## 3. Usage Examples - Advanced Cases (<10%)

### Example 6: Login with MFA and Device Tracking

```typescript
router.post("/login-mfa", async (req, res) => {
  const { username, password, mfaCode, deviceInfo } = req.body;

  // Fluent API for complex scenarios
  const result = await auth
    .advanced()
    .login(username, password)
    .withMFA(mfaCode)
    .withDevice(deviceInfo)
    .expiresIn("7d")
    .execute();

  if (result.success) {
    res.json({ token: result.data.token });
  } else {
    res.status(401).json({ error: result.error });
  }
});
```

### Example 7: Validate with Permission Check

```typescript
export const requireAdmin = async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  // Validate AND check permissions in one call
  const result = await auth
    .advanced()
    .validate(token)
    .requirePermissions("admin:write", "admin:delete")
    .execute();

  if (result.success) {
    req.user = result.data;
    next();
  } else {
    res.status(403).json({ error: result.error });
  }
};
```

## 4. Hidden Internal Complexity

The `Auth` class internally manages:

### 4.1 Service Orchestration (Hidden from Callers)

```typescript
// Internal implementation (callers never see this)
class AuthImpl implements Auth {
  private userService: UserService;
  private sessionService: SessionService;
  private auditLogService: AuditLogService;
  private permissionService: PermissionService;
  private branchService: BranchService;
  private bcrypt: typeof import("bcrypt");
  private jwt: typeof import("jsonwebtoken");
  private prisma: PrismaClient;

  async login(
    username: string,
    password: string,
  ): Promise<AuthResult<LoginResult>> {
    try {
      // 1. Find user (UserService)
      const user = await this.userService.findByUsername(username);
      if (!user)
        return {
          success: false,
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Invalid credentials",
          },
        };

      // 2. Verify password (bcrypt)
      const valid = await this.bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        // Log failed attempt (AuditLogService)
        await this.auditLogService.logFailedLogin(username);
        return {
          success: false,
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Invalid credentials",
          },
        };
      }

      // 3. Load permissions (PermissionService)
      const permissions = await this.permissionService.getUserPermissions(
        user.id,
      );

      // 4. Create session (SessionService)
      const session = await this.sessionService.create({
        userId: user.id,
        branchId: user.branchId,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h default
      });

      // 5. Generate JWT (jwt)
      const token = this.jwt.sign(
        { sessionId: session.id, userId: user.id },
        this.config.jwtSecret,
        { expiresIn: "24h" },
      );

      // 6. Log successful login (AuditLogService)
      await this.auditLogService.logSuccessfulLogin(user.id);

      return {
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            username: user.username,
            branchId: user.branchId,
            permissions: permissions.map((p) => p.name),
          },
          expiresAt: session.expiresAt,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Login failed" },
      };
    }
  }

  async validate(token: string): Promise<AuthResult<SessionData>> {
    try {
      // 1. Verify JWT (jwt)
      const decoded = this.jwt.verify(token, this.config.jwtSecret) as {
        sessionId: string;
        userId: string;
      };

      // 2. Check session validity (SessionService + cache)
      const session = await this.sessionService.findById(decoded.sessionId);
      if (!session || session.expiresAt < new Date()) {
        return {
          success: false,
          error: { code: "SESSION_EXPIRED", message: "Session expired" },
        };
      }

      // 3. Get cached user data (UserService with cache)
      const user = await this.userService.findById(decoded.userId);

      // 4. Get cached permissions (PermissionService with cache)
      const permissions = await this.permissionService.getUserPermissions(
        decoded.userId,
      );

      return {
        success: true,
        data: {
          userId: user.id,
          username: user.username,
          branchId: user.branchId,
          permissions: permissions.map((p) => p.name),
          sessionId: session.id,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: { code: "SESSION_EXPIRED", message: "Invalid token" },
      };
    }
  }
}
```

### 4.2 What's Hidden

1. **Service Coordination**: Orchestrates 5 data services (User, Session, AuditLog, Permission, Branch)
2. **Password Hashing**: bcrypt operations with configurable rounds
3. **Token Generation**: JWT signing and verification
4. **Database Transactions**: Prisma transactions for atomic operations
5. **Caching**: Session and permission caching for performance
6. **Audit Logging**: Automatic logging of auth events
7. **Error Handling**: Consistent error format across all operations
8. **Validation**: Input validation and sanitization
9. **Session Management**: Expiry checks, cleanup, refresh logic
10. **Security**: Rate limiting, brute force protection (internal)

## 5. Dependency Strategy

### 5.1 Dependency Injection via Factory

```typescript
// createAuth.ts - Factory with smart defaults

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AuthImpl } from "./AuthImpl";
import { UserService } from "./services/UserService";
import { SessionService } from "./services/SessionService";
import { AuditLogService } from "./services/AuditLogService";
import { PermissionService } from "./services/PermissionService";
import { BranchService } from "./services/BranchService";

export function createAuth(options?: {
  jwtSecret?: string;
  tokenExpiry?: string;
  bcryptRounds?: number;
  prisma?: PrismaClient;
}): Auth {
  // Smart defaults from environment
  const config = {
    jwtSecret:
      options?.jwtSecret ??
      process.env.JWT_SECRET ??
      "default-secret-change-me",
    tokenExpiry: options?.tokenExpiry ?? process.env.TOKEN_EXPIRY ?? "24h",
    bcryptRounds:
      options?.bcryptRounds ?? parseInt(process.env.BCRYPT_ROUNDS ?? "10"),
  };

  // Shared Prisma instance (singleton pattern)
  const prisma = options?.prisma ?? new PrismaClient();

  // Initialize all services (hidden from caller)
  const userService = new UserService(prisma);
  const sessionService = new SessionService(prisma);
  const auditLogService = new AuditLogService(prisma);
  const permissionService = new PermissionService(prisma);
  const branchService = new BranchService(prisma);

  // Return fully configured Auth instance
  return new AuthImpl({
    config,
    services: {
      user: userService,
      session: sessionService,
      auditLog: auditLogService,
      permission: permissionService,
      branch: branchService,
    },
    dependencies: {
      bcrypt,
      jwt,
      prisma,
    },
  });
}
```

### 5.2 Dependency Handling

| Dependency        | Strategy                                     | Rationale                               |
| ----------------- | -------------------------------------------- | --------------------------------------- |
| **bcrypt**        | Direct import, injected via factory          | Stable API, no need for abstraction     |
| **jwt**           | Direct import, injected via factory          | Stable API, secret configured via env   |
| **Prisma**        | Singleton instance, shared across services   | Connection pooling, transaction support |
| **Data Services** | Instantiated by factory, hidden from callers | Encapsulation, testability              |
| **Config**        | Environment variables with fallbacks         | 12-factor app principles                |

### 5.3 Testing Strategy

```typescript
// Easy to mock for testing
const mockAuth = createAuth({
  jwtSecret: "test-secret",
  tokenExpiry: "1h",
  bcryptRounds: 1, // Fast for tests
  prisma: mockPrismaClient, // In-memory or mock
});
```

## 6. Trade-offs Analysis

### ✅ Pros

1. **Trivial Common Case**: 90% of calls are one-liners with zero config
   - `auth.login(username, password)` - can't get simpler
   - `auth.validate(token)` - single call, returns everything needed

2. **Progressive Disclosure**: Complexity only appears when needed
   - Simple methods for simple cases
   - Fluent builder for advanced scenarios
   - Callers only see what they use

3. **Consistent Error Handling**: Unified `AuthResult<T>` type
   - No thrown exceptions to catch
   - Type-safe error codes
   - Easy to handle in callers

4. **Hidden Complexity**: Callers never see:
   - Service orchestration (5 services)
   - bcrypt/jwt details
   - Database transactions
   - Caching logic
   - Audit logging

5. **Single Entry Point**: `createAuth()` factory
   - Auto-configuration from environment
   - Easy to test (inject mocks)
   - Consistent across codebase

6. **Type Safety**: Full TypeScript support
   - Autocomplete for all methods
   - Compile-time error checking
   - Clear return types

7. **Performance**: Built-in optimizations
   - Session caching (validate is fast)
   - Permission caching
   - Connection pooling (shared Prisma)

### ❌ Cons

1. **Opinionated Defaults**: Less flexibility for edge cases
   - Token expiry is fixed (24h default)
   - bcrypt rounds are fixed (10 default)
   - Mitigation: Use `advanced()` builder or factory options

2. **Hidden Magic**: Callers don't see internal complexity
   - Harder to debug if something goes wrong
   - Need good logging/observability
   - Mitigation: Comprehensive error messages, debug mode

3. **Tight Coupling**: Auth class depends on 5 services
   - Changes to services may affect Auth
   - Harder to swap implementations
   - Mitigation: Services implement interfaces, DI via factory

4. **Memory Overhead**: Factory creates all services upfront
   - Even if some aren't used (e.g., quickSwitch rarely used)
   - Mitigation: Lazy initialization for rare services

5. **Testing Complexity**: Need to mock entire dependency tree
   - Factory creates many objects
   - Integration tests may be slow
   - Mitigation: Provide test helpers, mock factory

6. **Limited Customization**: Common methods don't accept options
   - Can't customize token expiry per-login (without advanced())
   - Can't add custom claims to JWT (without advanced())
   - Mitigation: Advanced builder for customization

7. **Learning Curve**: Two APIs to learn
   - Simple methods (90% case)
   - Advanced builder (10% case)
   - Mitigation: Good documentation, examples

### ⚖️ Trade-off Summary

| Aspect                | Optimized For               | Sacrificed                  |
| --------------------- | --------------------------- | --------------------------- |
| **Caller Experience** | Simplicity (one-liners)     | Flexibility (fewer options) |
| **Common Case**       | Zero config required        | Customization per-call      |
| **Error Handling**    | Consistency (no exceptions) | Granular error types        |
| **Dependencies**      | Hidden complexity           | Transparency                |
| **Performance**       | Built-in caching            | Memory overhead             |
| **Testing**           | Easy to mock factory        | Complex dependency tree     |

## 7. Implementation Checklist

- [ ] Create `Auth` interface with simple methods
- [ ] Implement `AuthImpl` class with service orchestration
- [ ] Create `AuthBuilder` for advanced cases
- [ ] Implement `createAuth()` factory with DI
- [ ] Add session caching for `validate()` performance
- [ ] Add permission caching
- [ ] Implement audit logging (transparent)
- [ ] Add comprehensive error types
- [ ] Write unit tests with mocked dependencies
- [ ] Write integration tests with real Prisma
- [ ] Document common usage patterns
- [ ] Document advanced builder patterns
- [ ] Add debug logging mode
- [ ] Performance benchmarks (validate should be <5ms with cache)

## 8. Migration Path

### Before (Current)

```typescript
// Caller needs to know about all services
const authService = new AuthService(
  userService,
  sessionService,
  auditLogService,
  permissionService,
  branchService,
);
const result = await authService.authenticateUser(username, password, {
  generateToken: true,
  logAudit: true,
});
```

### After (Optimized)

```typescript
// Caller just uses auth
const auth = createAuth();
const result = await auth.login(username, password);
```

**Migration is non-breaking**: Keep old `AuthService` for backward compatibility, gradually migrate callers to new `Auth` interface.

---

## Conclusion

This design optimizes for the **90% case** (login, validateSession) by making them **one-liners with zero configuration**, while still supporting advanced scenarios through a fluent builder API. The complexity of orchestrating 5 services, managing bcrypt/jwt, and handling caching is completely hidden from callers.

**Key Innovation**: Progressive disclosure - simple methods for simple cases, advanced builder only when needed.
