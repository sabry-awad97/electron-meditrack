# RFC: Module Deepening - Authentication & Session Management

**Status**: Proposed  
**Created**: 2026-03-19  
**Priority**: High  
**Confidence**: 85%  
**Estimated Effort**: 3-4 days

---

## Problem

### Architectural Friction

The current authentication system suffers from tight coupling and shallow module design:

**Current Structure:**

- `AuthService` depends on 5 data services (User, Session, AuditLog, Permission, Branch)
- Understanding login requires navigating 6 files
- Testing requires mocking 5 services + bcrypt + jwt
- Every auth operation touches 3-5 data services in specific order
- Password hashing, JWT generation, lockout logic scattered across methods

**The Pain:**

```typescript
// Current: AuthService orchestrates 5 services
const authService = new AuthService(
  userService, // 1. User lookup
  sessionService, // 2. Session management
  auditLogService, // 3. Audit logging
  permissionService, // 4. Permission fetching
  branchService, // 5. Branch validation
);

// Login flow touches all 5 services:
const result = await authService.login(input);
// Internally:
// - UserDataService.getUserByUsername()
// - UserDataService.incrementFailedAttempts()
// - BranchDataService.getBranchByCode()
// - SessionDataService.createSession()
// - AuditLogDataService.createAuditLog()
// - PermissionDataService.getPermissionNamesForRole()
```

**Integration Risks:**

- Changes to any data service can break AuthService
- Adding features (like MFA) requires modifying multiple services
- Test complexity grows exponentially with each new dependency
- Difficult to understand auth flow without reading 6 files

**What Friction I Encountered:**

- Had to bounce between 6 files to understand login flow
- Couldn't test auth logic without complex mock setup
- Adding audit logging required touching 3 files
- Session validation logic duplicated across methods
- No clear boundary for testing - mock internals or externals?

---

## Proposed Interface

### Caller-Optimized Design with Progressive Disclosure

**Interface signature:**

```typescript
// ============================================================================
// Core Auth Module - Optimized for Common Cases
// ============================================================================

interface AuthResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: AuthError;
}

interface AuthError {
  code:
    | "INVALID_CREDENTIALS"
    | "SESSION_EXPIRED"
    | "UNAUTHORIZED"
    | "ACCOUNT_LOCKED"
    | "INTERNAL_ERROR";
  message: string;
  details?: Record<string, unknown>;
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

  logout(token: string): Promise<AuthResult<void>>;
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<AuthResult<void>>;
  setPin(userId: string, pin: string): Promise<AuthResult<void>>;
  quickSwitch(
    token: string,
    branchId: string,
    pin: string,
  ): Promise<AuthResult<LoginResult>>;
  permissions(token: string): Promise<AuthResult<string[]>>;

  // -------------------------------------------------------------------------
  // ADVANCED CASES - Fluent builder for complex scenarios (<10% of usage)
  // -------------------------------------------------------------------------

  /**
   * Advanced operations with options (MFA, device tracking, custom expiry)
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

// Factory function - single entry point
function createAuth(options?: {
  jwtSecret?: string;
  tokenExpiry?: string;
  bcryptRounds?: number;
  prisma?: PrismaClient;
}): Auth;
```

**Usage example:**

```typescript
// ============================================================================
// BEFORE (Current) - Complex, requires knowing about all services
// ============================================================================

// Setup requires wiring 5 services
const authService = new AuthService(
  userService,
  sessionService,
  auditLogService,
  permissionService,
  branchService,
);

// Login
const result = await authService.login({
  username: "john",
  password: "password123",
  branchId: "main",
  ipAddress: req.ip,
  userAgent: req.headers["user-agent"],
  deviceId: "device-123",
  deviceName: "Chrome",
});

// Validate session
const session = await authService.validateSession(token);

// ============================================================================
// AFTER (Proposed) - Simple one-liners for common cases
// ============================================================================

// Setup is automatic
const auth = createAuth(); // Auto-configured from environment

// Login - ONE LINER
const result = await auth.login("john", "password123");

if (result.success) {
  res.json({ token: result.data.token, user: result.data.user });
} else {
  res.status(401).json({ error: result.error });
}

// Validate - ONE LINER
const validation = await auth.validate(token);

if (validation.success) {
  req.user = validation.data; // Full session data
  next();
} else {
  res.status(401).json({ error: validation.error });
}

// Advanced case (MFA) - Fluent API
const result = await auth
  .advanced()
  .login("john", "password123")
  .withMFA("123456")
  .withDevice("Chrome/Windows")
  .expiresIn("7d")
  .execute();
```

**Hidden complexity:**

The `Auth` module internally manages:

1. **Service Orchestration**: Coordinates 5 data services (User, Session, AuditLog, Permission, Branch)
2. **Password Hashing**: bcrypt operations with configurable rounds
3. **Token Management**: JWT generation, verification, refresh logic
4. **Session Lifecycle**: Creation, validation, expiration, cleanup
5. **Audit Logging**: Automatic logging of all auth events
6. **Security Measures**: Account lockout, brute force detection, rate limiting
7. **Caching**: Session and permission caching for performance
8. **Error Handling**: Consistent error mapping and logging
9. **Validation**: Input validation and business rules
10. **Database Transactions**: Atomic operations across multiple tables

---

## Dependency Strategy

**Category**: In-process + Local-substitutable

### In-process Dependencies

- Password hashing (bcrypt)
- JWT generation/verification
- Lockout logic
- Validation rules
- Business logic

**Strategy**: Merge into Auth module, test directly at boundary

### Local-substitutable Dependencies

- Database operations (Prisma)
- File system (for audit logs)

**Strategy**: Test with PGLite (in-memory Postgres) for integration tests

### Dependency Injection Architecture

```typescript
// Internal implementation (hidden from callers)
class AuthImpl implements Auth {
  constructor(
    private services: {
      user: UserDataService;
      session: SessionDataService;
      auditLog: AuditLogDataService;
      permission: PermissionDataService;
      branch: BranchDataService;
    },
    private crypto: {
      hashPassword: (password: string) => Promise<string>;
      verifyPassword: (password: string, hash: string) => Promise<boolean>;
    },
    private tokens: {
      generate: (payload: TokenPayload) => Promise<string>;
      verify: (token: string) => Promise<TokenPayload | null>;
    },
    private config: AuthConfig,
  ) {}

  async login(
    username: string,
    password: string,
  ): Promise<AuthResult<LoginResult>> {
    // Orchestrates all 5 services internally
    // Callers never see this complexity
  }
}

// Factory handles all dependency injection
export function createAuth(options?: AuthOptions): Auth {
  const prisma = options?.prisma ?? new PrismaClient();

  // Create all services
  const services = {
    user: new UserDataService(prisma),
    session: new SessionDataService(prisma),
    auditLog: new AuditLogDataService(prisma),
    permission: new PermissionDataService(prisma),
    branch: new BranchDataService(prisma),
  };

  // Create crypto provider
  const crypto = {
    hashPassword: (password) =>
      bcrypt.hash(password, options?.bcryptRounds ?? 10),
    verifyPassword: (password, hash) => bcrypt.compare(password, hash),
  };

  // Create token manager
  const tokens = {
    generate: (payload) =>
      jwt.sign(payload, options?.jwtSecret ?? process.env.JWT_SECRET),
    verify: (token) => {
      try {
        return jwt.verify(token, options?.jwtSecret ?? process.env.JWT_SECRET);
      } catch {
        return null;
      }
    },
  };

  return new AuthImpl(services, crypto, tokens, config);
}
```

**Testing Strategy:**

```typescript
// Unit tests - mock at boundary
const mockAuth = createAuth({
  jwtSecret: "test-secret",
  bcryptRounds: 1, // Fast for tests
  prisma: mockPrismaClient, // Mock Prisma
});

// Integration tests - use PGLite
const testAuth = createAuth({
  prisma: new PrismaClient({
    datasources: { db: { url: "file::memory:?cache=shared" } },
  }),
});

// Test login flow with real DB logic
const result = await testAuth.login("testuser", "password123");
expect(result.success).toBe(true);
expect(result.data.token).toBeDefined();
```

---

## Testing Strategy

### New Boundary Tests to Write

**1. Authentication Flows (with PGLite)**

- Login with valid credentials → Returns token and user data
- Login with invalid credentials → Returns INVALID_CREDENTIALS error
- Login with locked account → Returns ACCOUNT_LOCKED error
- Login increments failed attempts on failure
- Login resets failed attempts on success

**2. Session Management (with PGLite)**

- Validate valid session → Returns session data with permissions
- Validate expired session → Returns SESSION_EXPIRED error
- Validate invalid token → Returns SESSION_EXPIRED error
- Session validation updates lastActivityAt timestamp

**3. Password Management (with PGLite)**

- Change password with correct current password → Succeeds and invalidates all sessions
- Change password with incorrect current password → Returns INVALID_CREDENTIALS error
- Set PIN → Stores hashed PIN in database

**4. Quick Switch (with PGLite)**

- Quick switch with valid PIN → Creates new session with new branch
- Quick switch with invalid PIN → Returns INVALID_CREDENTIALS error
- Quick switch invalidates previous session

**5. Security Scenarios (with PGLite)**

- Account lockout after N failed attempts
- Lockout expires after configured duration
- Audit log created for all auth events
- Permissions cached and returned with session

**6. Error Handling**

- Database connection failure → Returns INTERNAL_ERROR
- Invalid input → Returns VALIDATION_ERROR
- Concurrent session limit enforcement

### Old Tests to Delete

**1. AuthService unit tests** (currently mock 5 services)

- `AuthService.login()` tests with mocked UserDataService, SessionDataService, etc.
- `AuthService.validateSession()` tests with mocked services
- `AuthService.changePassword()` tests with mocked services
- Tests that verify call order between services (implementation detail)

**2. Individual data service tests for auth-related methods**

- `UserDataService.getUserByUsername()` tests (covered by boundary tests)
- `SessionDataService.createSession()` tests (covered by boundary tests)
- `AuditLogDataService.createAuditLog()` tests (covered by boundary tests)

**3. Tests that mock bcrypt and jwt**

- Password hashing tests with mocked bcrypt
- Token generation tests with mocked jwt
- These become implementation details

### Test Environment Needs

**1. PGLite Setup**

```typescript
import { PGlite } from "@electric-sql/pglite";

// In-memory Postgres for tests
const db = new PGlite();
const prisma = new PrismaClient({
  datasources: { db: { url: db.connectionString } },
});

// Run migrations
await prisma.$executeRaw`CREATE TABLE users ...`;
await prisma.$executeRaw`CREATE TABLE sessions ...`;
```

**2. Test Fixtures**

```typescript
// Seed test data
async function seedTestData(prisma: PrismaClient) {
  await prisma.user.create({
    data: {
      username: "testuser",
      passwordHash: await bcrypt.hash("password123", 1),
      branchId: "test-branch",
      roleId: "test-role",
    },
  });
}
```

**3. Test Helpers**

```typescript
// Helper to create auth module for tests
function createTestAuth(): Auth {
  return createAuth({
    jwtSecret: "test-secret",
    bcryptRounds: 1, // Fast for tests
    prisma: testPrismaClient,
  });
}
```

---

## Implementation Recommendations

### What the Module Should Own (Responsibilities)

1. **Authentication Logic**
   - Credential verification (password, PIN)
   - Token generation and validation
   - Session lifecycle management
   - Account lockout and security measures

2. **Authorization**
   - Permission fetching and caching
   - Role-based access control
   - Branch access validation

3. **Audit Trail**
   - Logging all authentication events
   - Tracking failed login attempts
   - Recording session activities

4. **Security**
   - Password hashing and verification
   - Token signing and verification
   - Brute force protection
   - Session expiration enforcement

### What It Should Hide (Implementation Details)

1. **Data Access Patterns**
   - How users are stored and retrieved
   - How sessions are persisted
   - How audit logs are written
   - Database query optimization

2. **Cryptographic Operations**
   - bcrypt salt rounds and algorithm
   - JWT signing algorithm and secret management
   - Token payload structure

3. **Service Coordination**
   - Order of service calls
   - Transaction boundaries
   - Error recovery strategies
   - Caching strategies

4. **Performance Optimizations**
   - Session caching
   - Permission caching
   - Connection pooling
   - Query batching

### What It Should Expose (The Interface Contract)

1. **Authentication Operations**
   - `login(username, password)` → Returns token and user data
   - `logout(token)` → Invalidates session
   - `validate(token)` → Returns session data with permissions

2. **Account Management**
   - `changePassword(userId, current, new)` → Updates password
   - `setPin(userId, pin)` → Sets quick access PIN
   - `quickSwitch(token, branchId, pin)` → Switches branch context

3. **Query Operations**
   - `permissions(token)` → Returns user permissions
   - Advanced builder for complex scenarios

4. **Result Types**
   - `AuthResult<T>` with success/failure and data/error
   - Consistent error codes and messages

### How Callers Should Migrate

**Phase 1: Add New Module (No Breaking Changes)**

```typescript
// Install new auth module alongside existing AuthService
import { createAuth } from '@/modules/auth';
const auth = createAuth();

// Existing code continues to work
const authService = new AuthService(...);
```

**Phase 2: Migrate Routers (One at a Time)**

```typescript
// Before
router.post("/login", async (req, res) => {
  const result = await authService.login({
    username: req.body.username,
    password: req.body.password,
    branchId: req.body.branchId,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
    deviceId: req.body.deviceId,
    deviceName: req.body.deviceName,
  });
  // ...
});

// After
router.post("/login", async (req, res) => {
  const result = await auth.login(req.body.username, req.body.password);
  if (result.success) {
    res.json({ token: result.data.token, user: result.data.user });
  } else {
    res.status(401).json({ error: result.error });
  }
});
```

**Phase 3: Migrate Middleware**

```typescript
// Before
export const authed = async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const session = await authService.validateSession(token);
  req.user = session.user;
  req.permissions = session.permissions;
  next();
};

// After
export const authed = async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const result = await auth.validate(token);
  if (result.success) {
    req.user = result.data;
    next();
  } else {
    res.status(401).json({ error: result.error });
  }
};
```

**Phase 4: Remove Old AuthService**

```typescript
// Once all callers migrated, delete:
// - packages/api/src/server/services/AuthService.ts
// - Related tests that mock internal services
```

---

## Confidence Assessment

**Confidence level**: 85%

### Key Assumptions

1. **Usage patterns**: 90% of auth calls are login and validateSession
   - Validated by analyzing current codebase
   - These operations should be optimized for simplicity

2. **Scalability**: Session validation happens on every request
   - Built-in caching will handle performance
   - PGLite tests will verify performance characteristics

3. **Team familiarity**: Team prefers familiar method calls over novel patterns
   - Traditional methods easier to onboard than command pattern
   - Progressive disclosure (advanced builder) handles edge cases

4. **Future requirements**: MFA and OAuth are possibilities, not immediate needs
   - Advanced builder provides extension point
   - Can add new methods without breaking existing callers

### Risks

**Risk 1: Performance overhead from factory pattern**

- Mitigation: Singleton factory instance, lazy service initialization
- Validation: Benchmark session validation (<5ms target with caching)

**Risk 2: Hidden complexity makes debugging harder**

- Mitigation: Comprehensive logging, debug mode, clear error messages
- Validation: Add structured logging for all internal operations

**Risk 3: Migration effort underestimated**

- Mitigation: Phased migration, keep old AuthService during transition
- Validation: Migrate one router at a time, measure effort

**Risk 4: Testing with PGLite may not catch Prisma-specific issues**

- Mitigation: Also run integration tests against real Postgres in CI
- Validation: Compare PGLite and Postgres test results

### Alternatives Considered

**Alternative 1: Minimal Command/Query Pattern (2 methods)**

- Pros: Smallest surface area, maximum encapsulation
- Cons: Less intuitive, requires learning command pattern
- Why not chosen: Team familiarity and onboarding concerns

**Alternative 2: Flexible Plugin Architecture**

- Pros: Maximum extensibility, supports MFA/OAuth easily
- Cons: High initial complexity, over-engineering risk
- Why not chosen: YAGNI - don't need this flexibility yet

**Alternative 3: Keep Current AuthService, Just Refactor**

- Pros: No migration needed, familiar structure
- Cons: Doesn't solve coupling problem, still hard to test
- Why not chosen: Doesn't address core architectural issues

---

## Success Metrics

### Before (Current State)

- Files to understand login: 6 (AuthService + 5 data services)
- Lines of mock setup for tests: ~150 lines
- Public methods in AuthService: 10+
- Dependencies: 5 data services + bcrypt + jwt
- Test execution time: ~500ms (with mocks)

### After (Target State)

- Files to understand login: 1 (Auth module)
- Lines of mock setup for tests: ~20 lines (just factory config)
- Public methods in Auth: 7 (+ 1 advanced builder)
- Dependencies: Hidden behind factory
- Test execution time: ~100ms (with PGLite)

### Measurement Plan

1. **File navigation reduction**: Count files opened to understand login flow
2. **Test complexity reduction**: Measure lines of mock setup code
3. **Interface simplification**: Count public methods
4. **Coupling reduction**: Count direct dependencies
5. **Test performance**: Measure test suite execution time

---

## Implementation Checklist

- [ ] Create `Auth` interface with simple methods
- [ ] Implement `AuthImpl` class with service orchestration
- [ ] Create `AuthBuilder` for advanced cases
- [ ] Implement `createAuth()` factory with dependency injection
- [ ] Add session caching for `validate()` performance
- [ ] Add permission caching
- [ ] Implement audit logging (transparent)
- [ ] Add comprehensive error types
- [ ] Write boundary tests with PGLite
- [ ] Write integration tests with real Postgres
- [ ] Document common usage patterns
- [ ] Document advanced builder patterns
- [ ] Add debug logging mode
- [ ] Performance benchmarks (validate should be <5ms with cache)
- [ ] Migrate authRouter to new Auth module
- [ ] Migrate authed middleware to new Auth module
- [ ] Migrate other routers incrementally
- [ ] Delete old AuthService and related tests
- [ ] Update documentation and examples

---

## Next Steps

1. **Review this RFC** with the team
2. **Approve or request changes** to the proposed design
3. **Create implementation branch** (`feature/auth-module-deepening`)
4. **Implement Auth module** with tests (3-4 days)
5. **Migrate callers** incrementally (1-2 days)
6. **Measure success metrics** and document lessons learned
7. **Move to next candidate** (Database Infrastructure or Application Initialization)

---

## References

- [Module Deepening Candidates Document](./module-deepening-candidates.md)
- [Flexible Interface Design](./auth-module-flexible-interface-design.md)
- [Minimal Interface Design](./minimal-auth-interface-design.md)
- [Caller-Optimized Interface Design](./auth-interface-design.md)
- John Ousterhout, "A Philosophy of Software Design" (Deep Modules chapter)

---

**Document Status**: Ready for team review and approval
