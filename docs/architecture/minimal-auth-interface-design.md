# Minimal Authentication Interface Design

## Executive Summary

**Interface Size**: 1 primary method + 1 query method (2 total)
**Pattern**: Command/Query Separation (CQS) with discriminated unions
**Complexity Hidden**: 10+ operations, 5 data services, crypto operations, token management

---

## 1. The Minimal Interface

```typescript
// ============================================================================
// TYPES & COMMANDS
// ============================================================================

type AuthCommand =
  | { type: "login"; username: string; password: string; branchId?: string }
  | { type: "logout"; sessionId: string }
  | {
      type: "changePassword";
      userId: string;
      oldPassword: string;
      newPassword: string;
    }
  | { type: "setPin"; userId: string; pin: string }
  | { type: "quickSwitch"; sessionId: string; targetBranchId: string }
  | { type: "validateSession"; sessionId: string }
  | { type: "refreshToken"; refreshToken: string };

type AuthQuery =
  | { type: "getPermissions"; userId: string; branchId?: string }
  | { type: "getSession"; sessionId: string }
  | { type: "getUserSessions"; userId: string }
  | { type: "getAuditLog"; userId: string; limit?: number };

// Result types
type AuthResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: AuthError };

type AuthError = {
  code:
    | "INVALID_CREDENTIALS"
    | "SESSION_EXPIRED"
    | "UNAUTHORIZED"
    | "VALIDATION_ERROR"
    | "INTERNAL_ERROR";
  message: string;
  details?: Record<string, unknown>;
};

// Domain types
type LoginData = {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    username: string;
    branchId: string;
  };
  expiresAt: Date;
};

type SessionData = {
  id: string;
  userId: string;
  branchId: string;
  isValid: boolean;
  expiresAt: Date;
};

type PermissionData = {
  userId: string;
  branchId: string;
  permissions: string[];
  roles: string[];
};

// ============================================================================
// THE INTERFACE (2 METHODS)
// ============================================================================

interface IAuthModule {
  /**
   * Execute an authentication command (state-changing operations)
   * @param command - The command to execute
   * @returns Result with success/failure and data/error
   */
  execute<T extends AuthCommand>(
    command: T,
  ): Promise<AuthResult<InferCommandResult<T>>>;

  /**
   * Query authentication state (read-only operations)
   * @param query - The query to execute
   * @returns Result with success/failure and data/error
   */
  query<T extends AuthQuery>(
    query: T,
  ): Promise<AuthResult<InferQueryResult<T>>>;
}

// Type inference helpers
type InferCommandResult<T extends AuthCommand> = T extends { type: "login" }
  ? LoginData
  : T extends { type: "logout" }
    ? void
    : T extends { type: "changePassword" }
      ? void
      : T extends { type: "setPin" }
        ? void
        : T extends { type: "quickSwitch" }
          ? SessionData
          : T extends { type: "validateSession" }
            ? SessionData
            : T extends { type: "refreshToken" }
              ? LoginData
              : never;

type InferQueryResult<T extends AuthQuery> = T extends {
  type: "getPermissions";
}
  ? PermissionData
  : T extends { type: "getSession" }
    ? SessionData
    : T extends { type: "getUserSessions" }
      ? SessionData[]
      : T extends { type: "getAuditLog" }
        ? AuditLogEntry[]
        : never;

type AuditLogEntry = {
  id: string;
  userId: string;
  action: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
};
```

---

## 2. Usage Examples

### Example 1: Login Flow

```typescript
// Caller code - clean and simple
async function handleLogin(username: string, password: string) {
  const result = await authModule.execute({
    type: "login",
    username,
    password,
    branchId: "main-branch",
  });

  if (result.success) {
    // TypeScript knows result.data is LoginData
    const { sessionId, accessToken, user } = result.data;
    console.log(`Welcome ${user.username}!`);
    return { sessionId, accessToken };
  } else {
    // TypeScript knows result.error is AuthError
    console.error(`Login failed: ${result.error.message}`);
    throw new Error(result.error.message);
  }
}
```

### Example 2: Permission Check

```typescript
async function checkUserPermissions(userId: string, branchId: string) {
  const result = await authModule.query({
    type: "getPermissions",
    userId,
    branchId,
  });

  if (result.success) {
    const { permissions, roles } = result.data;
    return permissions.includes("admin.write");
  }

  return false;
}
```

### Example 3: Session Validation

```typescript
async function validateRequest(sessionId: string) {
  const result = await authModule.execute({
    type: "validateSession",
    sessionId,
  });

  if (!result.success) {
    throw new UnauthorizedError(result.error.message);
  }

  return result.data; // SessionData
}
```

### Example 4: Quick Branch Switch

```typescript
async function switchBranch(sessionId: string, targetBranchId: string) {
  const result = await authModule.execute({
    type: "quickSwitch",
    sessionId,
    targetBranchId,
  });

  if (result.success) {
    console.log(`Switched to branch: ${result.data.branchId}`);
    return result.data.sessionId;
  } else {
    console.error(`Switch failed: ${result.error.message}`);
  }
}
```

### Example 5: Audit Log Query

```typescript
async function getUserActivity(userId: string) {
  const result = await authModule.query({
    type: "getAuditLog",
    userId,
    limit: 50,
  });

  if (result.success) {
    return result.data.map((entry) => ({
      action: entry.action,
      timestamp: entry.timestamp,
    }));
  }

  return [];
}
```

---

## 3. Internal Complexity Hidden

### What's Hidden Behind the Interface

```typescript
// Internal implementation (not exposed to callers)
class AuthModule implements IAuthModule {
  constructor(
    private userService: UserDataService,
    private sessionService: SessionDataService,
    private auditService: AuditLogDataService,
    private permissionService: PermissionDataService,
    private branchService: BranchDataService,
    private crypto: CryptoProvider, // bcrypt wrapper
    private tokenManager: TokenManager, // jwt wrapper
    private db: PrismaClient,
  ) {}

  async execute<T extends AuthCommand>(
    command: T,
  ): Promise<AuthResult<InferCommandResult<T>>> {
    try {
      // Route to appropriate handler
      switch (command.type) {
        case "login":
          return (await this.handleLogin(command)) as any;
        case "logout":
          return (await this.handleLogout(command)) as any;
        case "changePassword":
          return (await this.handleChangePassword(command)) as any;
        case "setPin":
          return (await this.handleSetPin(command)) as any;
        case "quickSwitch":
          return (await this.handleQuickSwitch(command)) as any;
        case "validateSession":
          return (await this.handleValidateSession(command)) as any;
        case "refreshToken":
          return (await this.handleRefreshToken(command)) as any;
        default:
          return this.error("VALIDATION_ERROR", "Unknown command type");
      }
    } catch (error) {
      return this.handleError(error);
    }
  }

  async query<T extends AuthQuery>(
    query: T,
  ): Promise<AuthResult<InferQueryResult<T>>> {
    try {
      switch (query.type) {
        case "getPermissions":
          return (await this.handleGetPermissions(query)) as any;
        case "getSession":
          return (await this.handleGetSession(query)) as any;
        case "getUserSessions":
          return (await this.handleGetUserSessions(query)) as any;
        case "getAuditLog":
          return (await this.handleGetAuditLog(query)) as any;
        default:
          return this.error("VALIDATION_ERROR", "Unknown query type");
      }
    } catch (error) {
      return this.handleError(error);
    }
  }

  // ========================================================================
  // PRIVATE HANDLERS (Hidden Complexity)
  // ========================================================================

  private async handleLogin(cmd: Extract<AuthCommand, { type: "login" }>) {
    // 1. Validate user credentials
    const user = await this.userService.findByUsername(cmd.username);
    if (!user) {
      return this.error("INVALID_CREDENTIALS", "Invalid username or password");
    }

    // 2. Verify password using bcrypt
    const isValid = await this.crypto.comparePassword(
      cmd.password,
      user.passwordHash,
    );
    if (!isValid) {
      await this.auditService.log({
        userId: user.id,
        action: "LOGIN_FAILED",
        metadata: { reason: "invalid_password" },
      });
      return this.error("INVALID_CREDENTIALS", "Invalid username or password");
    }

    // 3. Validate branch access
    const branchId = cmd.branchId || user.defaultBranchId;
    const hasAccess = await this.branchService.userHasAccess(user.id, branchId);
    if (!hasAccess) {
      return this.error("UNAUTHORIZED", "No access to specified branch");
    }

    // 4. Create session
    const session = await this.sessionService.create({
      userId: user.id,
      branchId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
    });

    // 5. Generate JWT tokens
    const accessToken = await this.tokenManager.generateAccessToken({
      userId: user.id,
      sessionId: session.id,
      branchId,
    });
    const refreshToken = await this.tokenManager.generateRefreshToken({
      userId: user.id,
      sessionId: session.id,
    });

    // 6. Log successful login
    await this.auditService.log({
      userId: user.id,
      action: "LOGIN_SUCCESS",
      metadata: { branchId, sessionId: session.id },
    });

    return this.success({
      sessionId: session.id,
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        branchId,
      },
      expiresAt: session.expiresAt,
    });
  }

  private async handleChangePassword(
    cmd: Extract<AuthCommand, { type: "changePassword" }>,
  ) {
    // 1. Get user
    const user = await this.userService.findById(cmd.userId);
    if (!user) {
      return this.error("VALIDATION_ERROR", "User not found");
    }

    // 2. Verify old password
    const isValid = await this.crypto.comparePassword(
      cmd.oldPassword,
      user.passwordHash,
    );
    if (!isValid) {
      return this.error("INVALID_CREDENTIALS", "Current password is incorrect");
    }

    // 3. Hash new password
    const newHash = await this.crypto.hashPassword(cmd.newPassword);

    // 4. Update in database
    await this.userService.updatePassword(cmd.userId, newHash);

    // 5. Invalidate all sessions (force re-login)
    await this.sessionService.invalidateAllForUser(cmd.userId);

    // 6. Audit log
    await this.auditService.log({
      userId: cmd.userId,
      action: "PASSWORD_CHANGED",
    });

    return this.success(undefined);
  }

  private async handleGetPermissions(
    query: Extract<AuthQuery, { type: "getPermissions" }>,
  ) {
    // 1. Get user permissions
    const permissions = await this.permissionService.getForUser(
      query.userId,
      query.branchId,
    );

    // 2. Get user roles
    const roles = await this.permissionService.getRolesForUser(query.userId);

    return this.success({
      userId: query.userId,
      branchId: query.branchId || "default",
      permissions: permissions.map((p) => p.name),
      roles: roles.map((r) => r.name),
    });
  }

  // ... other handlers ...

  // ========================================================================
  // UTILITY METHODS
  // ========================================================================

  private success<T>(data: T): AuthResult<T> {
    return { success: true, data };
  }

  private error(
    code: AuthError["code"],
    message: string,
    details?: Record<string, unknown>,
  ): AuthResult<never> {
    return { success: false, error: { code, message, details } };
  }

  private handleError(error: unknown): AuthResult<never> {
    console.error("Auth module error:", error);
    return this.error("INTERNAL_ERROR", "An unexpected error occurred");
  }
}
```

### Hidden Complexity Summary

1. **5 Data Services Orchestration**: UserDataService, SessionDataService, AuditLogDataService, PermissionDataService, BranchDataService
2. **Password Hashing**: bcrypt operations (hash, compare)
3. **Token Management**: JWT generation, validation, refresh logic
4. **Database Transactions**: Prisma operations across multiple tables
5. **Session Lifecycle**: Creation, validation, expiration, invalidation
6. **Audit Logging**: Automatic logging of all auth events
7. **Error Handling**: Consistent error mapping and logging
8. **Validation Logic**: Input validation, business rules
9. **Security Checks**: Branch access, permission verification
10. **Token Refresh Flow**: Refresh token validation and new token generation

---

## 4. Dependency Strategy

### Dependency Injection Architecture

```typescript
// ============================================================================
// DEPENDENCY ABSTRACTIONS
// ============================================================================

interface CryptoProvider {
  hashPassword(password: string): Promise<string>;
  comparePassword(password: string, hash: string): Promise<boolean>;
  hashPin(pin: string): Promise<string>;
  comparePin(pin: string, hash: string): Promise<boolean>;
}

interface TokenManager {
  generateAccessToken(payload: TokenPayload): Promise<string>;
  generateRefreshToken(payload: TokenPayload): Promise<string>;
  verifyAccessToken(token: string): Promise<TokenPayload | null>;
  verifyRefreshToken(token: string): Promise<TokenPayload | null>;
}

interface UserDataService {
  findById(id: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  updatePin(userId: string, pinHash: string): Promise<void>;
}

interface SessionDataService {
  create(data: CreateSessionData): Promise<Session>;
  findById(id: string): Promise<Session | null>;
  findByUserId(userId: string): Promise<Session[]>;
  invalidate(sessionId: string): Promise<void>;
  invalidateAllForUser(userId: string): Promise<void>;
  isValid(sessionId: string): Promise<boolean>;
}

interface AuditLogDataService {
  log(entry: CreateAuditLogEntry): Promise<void>;
  getForUser(userId: string, limit?: number): Promise<AuditLogEntry[]>;
}

interface PermissionDataService {
  getForUser(userId: string, branchId?: string): Promise<Permission[]>;
  getRolesForUser(userId: string): Promise<Role[]>;
  userHasPermission(
    userId: string,
    permission: string,
    branchId?: string,
  ): Promise<boolean>;
}

interface BranchDataService {
  findById(id: string): Promise<Branch | null>;
  userHasAccess(userId: string, branchId: string): Promise<boolean>;
}

// ============================================================================
// CONCRETE IMPLEMENTATIONS
// ============================================================================

class BcryptCryptoProvider implements CryptoProvider {
  constructor(private saltRounds: number = 10) {}

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async hashPin(pin: string): Promise<string> {
    return bcrypt.hash(pin, this.saltRounds);
  }

  async comparePin(pin: string, hash: string): Promise<boolean> {
    return bcrypt.compare(pin, hash);
  }
}

class JwtTokenManager implements TokenManager {
  constructor(
    private accessSecret: string,
    private refreshSecret: string,
    private accessExpiry: string = "15m",
    private refreshExpiry: string = "7d",
  ) {}

  async generateAccessToken(payload: TokenPayload): Promise<string> {
    return jwt.sign(payload, this.accessSecret, {
      expiresIn: this.accessExpiry,
    });
  }

  async generateRefreshToken(payload: TokenPayload): Promise<string> {
    return jwt.sign(payload, this.refreshSecret, {
      expiresIn: this.refreshExpiry,
    });
  }

  async verifyAccessToken(token: string): Promise<TokenPayload | null> {
    try {
      return jwt.verify(token, this.accessSecret) as TokenPayload;
    } catch {
      return null;
    }
  }

  async verifyRefreshToken(token: string): Promise<TokenPayload | null> {
    try {
      return jwt.verify(token, this.refreshSecret) as TokenPayload;
    } catch {
      return null;
    }
  }
}

class PrismaUserDataService implements UserDataService {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { username } });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  async updatePin(userId: string, pinHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { pinHash },
    });
  }
}

// ... similar implementations for other services ...

// ============================================================================
// FACTORY / COMPOSITION ROOT
// ============================================================================

export function createAuthModule(config: AuthModuleConfig): IAuthModule {
  const prisma = new PrismaClient();

  // Create dependencies
  const crypto = new BcryptCryptoProvider(config.bcryptRounds);
  const tokenManager = new JwtTokenManager(
    config.jwtAccessSecret,
    config.jwtRefreshSecret,
    config.accessTokenExpiry,
    config.refreshTokenExpiry,
  );

  // Create data services
  const userService = new PrismaUserDataService(prisma);
  const sessionService = new PrismaSessionDataService(prisma);
  const auditService = new PrismaAuditLogDataService(prisma);
  const permissionService = new PrismaPermissionDataService(prisma);
  const branchService = new PrismaBranchDataService(prisma);

  // Compose and return
  return new AuthModule(
    userService,
    sessionService,
    auditService,
    permissionService,
    branchService,
    crypto,
    tokenManager,
    prisma,
  );
}

// Usage
const authModule = createAuthModule({
  bcryptRounds: 12,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET!,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET!,
  accessTokenExpiry: "15m",
  refreshTokenExpiry: "7d",
});
```

### Dependency Strategy Benefits

1. **Testability**: Easy to mock dependencies for unit tests
2. **Flexibility**: Can swap implementations (e.g., Argon2 instead of bcrypt)
3. **Separation of Concerns**: Each service has single responsibility
4. **Configuration**: All external dependencies configured at composition root
5. **No Leaky Abstractions**: Callers don't know about bcrypt, jwt, or Prisma

---

## 5. Trade-offs Analysis

### ✅ Pros

1. **Minimal Surface Area**
   - Only 2 methods to learn and use
   - Single import: `IAuthModule`
   - Consistent API pattern across all operations

2. **Type Safety**
   - Discriminated unions provide excellent TypeScript inference
   - Compile-time validation of command/query structure
   - Result types automatically inferred

3. **Discoverability**
   - All operations visible in `AuthCommand` and `AuthQuery` types
   - IDE autocomplete shows all available operations
   - Self-documenting through type definitions

4. **Extensibility**
   - Add new operations by extending union types
   - No interface changes required
   - Backward compatible

5. **Testability**
   - Easy to mock: just implement 2 methods
   - Command/query separation simplifies testing
   - Dependencies injected, not hardcoded

6. **Consistency**
   - All operations return same `AuthResult<T>` structure
   - Uniform error handling
   - Predictable patterns

7. **Encapsulation**
   - Complete hiding of 5 data services
   - Crypto operations abstracted
   - Database details hidden

8. **Maintainability**
   - Changes to internal implementation don't affect callers
   - Easy to refactor internals
   - Clear separation between interface and implementation

### ❌ Cons

1. **Learning Curve**
   - Developers must learn command/query pattern
   - More complex than simple method calls
   - Requires understanding of discriminated unions

2. **Verbosity**
   - More typing required: `execute({ type: 'login', ... })`
   - vs simple: `login(username, password)`
   - Object creation overhead

3. **Runtime Overhead**
   - Switch statement routing adds small performance cost
   - Object allocation for each command/query
   - Type checking at runtime

4. **Debugging Complexity**
   - Stack traces go through routing layer
   - Harder to set breakpoints on specific operations
   - More indirection to follow

5. **IDE Support**
   - "Go to definition" goes to interface, not handler
   - Harder to find implementation of specific command
   - Refactoring tools may not work as well

6. **Type Complexity**
   - `InferCommandResult` and `InferQueryResult` are complex
   - Type errors can be cryptic
   - Requires advanced TypeScript knowledge

7. **No Method-Specific Documentation**
   - JSDoc comments on union types less discoverable
   - Can't document each operation separately in interface
   - Documentation lives in type definitions

8. **Potential Over-Engineering**
   - May be overkill for simple auth needs
   - More abstraction than necessary for small teams
   - Adds complexity that may not be needed

### ⚖️ When to Use This Pattern

**Use when:**

- You have 10+ related operations
- You want maximum encapsulation
- You need to hide complex dependencies
- You're building a library/framework
- You want to enforce consistent error handling
- You need easy extensibility

**Don't use when:**

- You have < 5 operations
- Team is unfamiliar with advanced TypeScript
- Performance is critical (microseconds matter)
- You need simple, obvious code
- You're building a small internal tool

---

## 6. Alternative: Even More Minimal (1 Method)

If you want to go even more radical, combine command and query:

```typescript
type AuthOperation = AuthCommand | AuthQuery;

interface IAuthModule {
  /**
   * Execute any authentication operation
   */
  execute<T extends AuthOperation>(
    operation: T,
  ): Promise<AuthResult<InferOperationResult<T>>>;
}

// Usage
await authModule.execute({ type: "login", username, password });
await authModule.execute({ type: "getPermissions", userId });
```

**Trade-off**: Loses command/query separation (CQS principle), but gains ultimate simplicity.

---

## 7. Comparison with Traditional Interface

### Traditional (10+ methods)

```typescript
interface IAuthService {
  login(
    username: string,
    password: string,
    branchId?: string,
  ): Promise<LoginResult>;
  logout(sessionId: string): Promise<void>;
  validateSession(sessionId: string): Promise<SessionData>;
  changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void>;
  setPin(userId: string, pin: string): Promise<void>;
  quickSwitch(sessionId: string, targetBranchId: string): Promise<SessionData>;
  getPermissions(userId: string, branchId?: string): Promise<PermissionData>;
  getSession(sessionId: string): Promise<SessionData>;
  getUserSessions(userId: string): Promise<SessionData[]>;
  getAuditLog(userId: string, limit?: number): Promise<AuditLogEntry[]>;
  refreshToken(refreshToken: string): Promise<LoginResult>;
}
```

**Pros**: Simple, obvious, familiar
**Cons**: Large surface area, harder to extend, more to mock

### Minimal (2 methods)

```typescript
interface IAuthModule {
  execute<T extends AuthCommand>(
    command: T,
  ): Promise<AuthResult<InferCommandResult<T>>>;
  query<T extends AuthQuery>(
    query: T,
  ): Promise<AuthResult<InferQueryResult<T>>>;
}
```

**Pros**: Tiny surface area, easy to extend, easy to mock
**Cons**: Less obvious, requires learning pattern

---

## Conclusion

This design reduces the interface from **10+ methods to 2 methods** while maintaining full functionality. The command/query pattern with discriminated unions provides:

- **Maximum encapsulation**: All complexity hidden
- **Type safety**: Full TypeScript inference
- **Extensibility**: Add operations without interface changes
- **Consistency**: Uniform error handling and result types
- **Testability**: Easy to mock and test

The trade-off is increased abstraction and a learning curve, but for a complex auth system with 5 data services and multiple dependencies, this pattern provides excellent long-term maintainability and flexibility.
