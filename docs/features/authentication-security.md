# Authentication & Security System

## 🧠 Feature Design: Role-Based Access Control & Security

### [UNDERSTAND]

**Framing:** Implement comprehensive authentication system with role-based permissions, audit logging, session management, and PIN-based quick switching for pharmacy POS environment while maintaining offline-first architecture.

**Affected Layers:**

- Database schema (User, Role, Permission, Session, AuditLog models)
- Services (AuthService, SessionService, AuditService, PermissionService)
- API routers (authRouter, userRouter, auditRouter)
- Electron main process (secure credential storage)
- UI (login screen, user management, session timeout, quick switch)
- Middleware (authentication, authorization, audit logging)

**Creative Constraint:** Must work offline-first (local SQLite), support PIN-based quick switching for POS efficiency, maintain security without sacrificing UX, and provide comprehensive audit trails for pharmacy compliance.

---

### [ANALYZE]

**Approach:** Technical Lens Matrix + Security-First Design + Jobs-to-be-Done (cashier/pharmacist/manager/admin perspectives)

**Assumptions:**

- Users authenticate once per session, then use PIN for quick switching
- Passwords stored with bcrypt/argon2 (never plain text)
- Audit logs are immutable and never deleted (compliance requirement)
- Offline authentication uses local credential cache
- Multi-device sessions are tracked but not enforced (single-device pharmacy terminals)
- Role hierarchy: Admin > Manager > Pharmacist > Cashier

**Dependencies:**

- Requires EventBus for audit event emission (already exists)
- Needs secure storage for credentials (Electron safeStorage API)
- Depends on branch context (user belongs to branch)
- May need encryption for sensitive audit data

---

## [STRATEGIZE] - Implementation Design

### 📊 Database Schema

#### Core Authentication Models

```prisma
/// User account with authentication credentials
model User {
  id            String    @id @default(uuid())
  username      String    @unique
  email         String    @unique
  passwordHash  String    // bcrypt/argon2 hash
  pin           String?   // 4-6 digit PIN for quick switching (hashed)
  firstName     String
  lastName      String
  phone         String?
  roleId        String
  branchId      String    // Primary branch
  isActive      Boolean   @default(true)
  mustChangePassword Boolean @default(false)
  lastLoginAt   DateTime?
  lastLoginIp   String?
  failedLoginAttempts Int @default(0)
  lockedUntil   DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  role          Role      @relation(fields: [roleId], references: [id])
  branch        Branch    @relation(fields: [branchId], references: [id])
  sessions      Session[]
  auditLogs     AuditLog[]

  @@index([username])
  @@index([email])
  @@index([roleId])
  @@index([branchId])
  @@index([isActive])
}
```

```prisma
/// Role definition with hierarchical permissions
model Role {
id String @id @default(uuid())
name String @unique // ADMIN, MANAGER, PHARMACIST, CASHIER
displayName String
description String?
level Int // Hierarchy: 1=Admin, 2=Manager, 3=Pharmacist, 4=Cashier
isSystem Boolean @default(false) // System roles cannot be deleted
createdAt DateTime @default(now())
updatedAt DateTime @updatedAt

// Relations
users User[]
permissions RolePermission[]

@@index([name])
@@index([level])
}

/// Permission definition (granular access control)
model Permission {
id String @id @default(uuid())
name String @unique // e.g., "sale:create", "inventory:adjust"
resource String // e.g., "sale", "inventory", "user"
action String // e.g., "create", "read", "update", "delete"
description String?
createdAt DateTime @default(now())

// Relations
roles RolePermission[]

@@unique([resource, action])
@@index([resource])
}

/// Many-to-many relationship between roles and permissions
model RolePermission {
id String @id @default(uuid())
roleId String
permissionId String
createdAt DateTime @default(now())

// Relations
role Role @relation(fields: [roleId], references: [id], onDelete: Cascade)
permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)

@@unique([roleId, permissionId])
@@index([roleId])
@@index([permissionId])
}

/// Active user sessions
model Session {
id String @id @default(uuid())
userId String
token String @unique // JWT or session token
deviceId String? // Device identifier
deviceName String? // e.g., "POS Terminal 1"
ipAddress String?
userAgent String?
branchId String // Session is branch-specific
expiresAt DateTime
lastActivityAt DateTime @default(now())
isActive Boolean @default(true)
createdAt DateTime @default(now())

// Relations
user User @relation(fields: [userId], references: [id], onDelete: Cascade)
branch Branch @relation(fields: [branchId], references: [id])

@@index([userId])
@@index([token])
@@index([branchId])
@@index([expiresAt])
@@index([isActive])
}

/// Audit log for compliance and security tracking
model AuditLog {
id String @id @default(uuid())
userId String? // Null for system actions
username String? // Denormalized for performance
branchId String?
action String // e.g., "user:login", "sale:create", "inventory:adjust"
resource String // e.g., "user", "sale", "inventory"
resourceId String? // ID of affected resource
details String? // JSON string with additional context
ipAddress String?
userAgent String?
success Boolean @default(true)
errorMessage String?
timestamp DateTime @default(now())

// Relations
user User? @relation(fields: [userId], references: [id])
branch Branch? @relation(fields: [branchId], references: [id])

@@index([userId])
@@index([branchId])
@@index([action])
@@index([resource])
@@index([timestamp])
@@index([success])
}

/// Password reset tokens
model PasswordResetToken {
id String @id @default(uuid())
userId String
token String @unique
expiresAt DateTime
usedAt DateTime?
createdAt DateTime @default(now())

@@index([token])
@@index([userId])
@@index([expiresAt])
}
```

#### Schema Updates

```prisma
// Add to Branch model
model Branch {
  // ... existing fields

  // Relations
  users       User[]
  sessions    Session[]
  auditLogs   AuditLog[]
}
```

---

### 🏗️ Service Layer Architecture

#### AuthService

```typescript
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomBytes } from "crypto";

/**
 * AuthService
 * Handles authentication, authorization, and session management
 */
export class AuthService {
  private readonly SALT_ROUNDS = 12;
  private readonly JWT_SECRET =
    process.env.JWT_SECRET || "change-me-in-production";
  private readonly SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours
  private readonly PIN_LENGTH = 4;
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

  // ============================================================================
  // AUTHENTICATION
  // ============================================================================

  /**
   * Login with username/email and password
   * Returns user, session token, and permissions
   */
  async login(
    usernameOrEmail: string,
    password: string,
    branchId: string,
    deviceInfo?: DeviceInfo,
  ): Promise<LoginResult> {
    // 1. Find user
    const user = await this.findUserByUsernameOrEmail(usernameOrEmail);
    if (!user || !user.isActive) {
      await this.auditService.log({
        action: "user:login",
        resource: "user",
        success: false,
        errorMessage: "Invalid credentials",
        ipAddress: deviceInfo?.ipAddress,
      });
      throw new AuthenticationError("Invalid credentials");
    }

    // 2. Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AuthenticationError("Account is locked. Try again later.");
    }

    // 3. Verify password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      await this.handleFailedLogin(user.id);
      throw new AuthenticationError("Invalid credentials");
    }

    // 4. Reset failed attempts
    await this.resetFailedAttempts(user.id);

    // 5. Create session
    const session = await this.createSession(user.id, branchId, deviceInfo);

    // 6. Get permissions
    const permissions = await this.getPermissions(user.roleId);

    // 7. Update last login
    await this.updateLastLogin(user.id, deviceInfo?.ipAddress);

    // 8. Audit log
    await this.auditService.log({
      userId: user.id,
      username: user.username,
      branchId,
      action: "user:login",
      resource: "user",
      resourceId: user.id,
      success: true,
      ipAddress: deviceInfo?.ipAddress,
    });

    return {
      user: this.sanitizeUser(user),
      token: session.token,
      permissions,
      mustChangePassword: user.mustChangePassword,
    };
  }

  /**
   * Quick switch using PIN (for POS efficiency)
   * Assumes user is already authenticated in current session
   */
  async quickSwitch(
    pin: string,
    currentSessionToken: string,
  ): Promise<QuickSwitchResult> {
    // 1. Verify current session is valid
    const currentSession = await this.validateSession(currentSessionToken);
    if (!currentSession) {
      throw new AuthenticationError("Invalid session");
    }

    // 2. Find user by PIN
    const user = await this.findUserByPin(pin, currentSession.branchId);
    if (!user || !user.isActive) {
      await this.auditService.log({
        branchId: currentSession.branchId,
        action: "user:quick_switch",
        resource: "user",
        success: false,
        errorMessage: "Invalid PIN",
      });
      throw new AuthenticationError("Invalid PIN");
    }

    // 3. Deactivate current session
    await this.deactivateSession(currentSessionToken);

    // 4. Create new session for switched user
    const newSession = await this.createSession(
      user.id,
      currentSession.branchId,
      { deviceId: currentSession.deviceId },
    );

    // 5. Get permissions
    const permissions = await this.getPermissions(user.roleId);

    // 6. Audit log
    await this.auditService.log({
      userId: user.id,
      username: user.username,
      branchId: currentSession.branchId,
      action: "user:quick_switch",
      resource: "user",
      resourceId: user.id,
      success: true,
    });

    return {
      user: this.sanitizeUser(user),
      token: newSession.token,
      permissions,
    };
  }

  /**
   * Logout and invalidate session
   */
  async logout(sessionToken: string): Promise<void> {
    const session = await this.validateSession(sessionToken);
    if (session) {
      await this.deactivateSession(sessionToken);
      await this.auditService.log({
        userId: session.userId,
        branchId: session.branchId,
        action: "user:logout",
        resource: "user",
        resourceId: session.userId,
        success: true,
      });
    }
  }

  /**
   * Validate session token and return session info
   */
  async validateSession(token: string): Promise<Session | null> {
    const session = await this.sessionRepository.findByToken(token);

    if (!session || !session.isActive) {
      return null;
    }

    // Check expiration
    if (session.expiresAt < new Date()) {
      await this.deactivateSession(token);
      return null;
    }

    // Update last activity
    await this.updateSessionActivity(session.id);

    return session;
  }

  // ============================================================================
  // USER MANAGEMENT
  // ============================================================================

  /**
   * Create new user
   */
  async createUser(input: CreateUserInput): Promise<User> {
    // 1. Validate input
    this.validateUserInput(input);

    // 2. Check if username/email already exists
    const existing = await this.findUserByUsernameOrEmail(input.username);
    if (existing) {
      throw new ValidationError("Username or email already exists");
    }

    // 3. Hash password
    const passwordHash = await bcrypt.hash(input.password, this.SALT_ROUNDS);

    // 4. Hash PIN if provided
    let pinHash: string | null = null;
    if (input.pin) {
      this.validatePin(input.pin);
      pinHash = await bcrypt.hash(input.pin, this.SALT_ROUNDS);
    }

    // 5. Create user
    const user = await this.userRepository.create({
      ...input,
      passwordHash,
      pin: pinHash,
      mustChangePassword: input.mustChangePassword ?? true,
    });

    // 6. Audit log
    await this.auditService.log({
      action: "user:create",
      resource: "user",
      resourceId: user.id,
      details: JSON.stringify({ username: user.username, role: input.roleId }),
      success: true,
    });

    return this.sanitizeUser(user);
  }

  /**
   * Update user
   */
  async updateUser(userId: string, input: UpdateUserInput): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    const updated = await this.userRepository.update(userId, input);

    await this.auditService.log({
      action: "user:update",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify(input),
      success: true,
    });

    return this.sanitizeUser(updated);
  }

  /**
   * Change password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      throw new AuthenticationError("Current password is incorrect");
    }

    // Validate new password
    this.validatePassword(newPassword);

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

    // Update password
    await this.userRepository.update(userId, {
      passwordHash,
      mustChangePassword: false,
    });

    // Invalidate all sessions
    await this.invalidateAllUserSessions(userId);

    await this.auditService.log({
      userId,
      action: "user:change_password",
      resource: "user",
      resourceId: userId,
      success: true,
    });
  }

  /**
   * Set/update PIN for quick switching
   */
  async setPin(userId: string, pin: string): Promise<void> {
    this.validatePin(pin);

    const pinHash = await bcrypt.hash(pin, this.SALT_ROUNDS);

    await this.userRepository.update(userId, { pin: pinHash });

    await this.auditService.log({
      userId,
      action: "user:set_pin",
      resource: "user",
      resourceId: userId,
      success: true,
    });
  }

  /**
   * Reset password (admin action)
   */
  async resetPassword(userId: string, newPassword: string): Promise<void> {
    this.validatePassword(newPassword);

    const passwordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

    await this.userRepository.update(userId, {
      passwordHash,
      mustChangePassword: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
    });

    await this.invalidateAllUserSessions(userId);

    await this.auditService.log({
      action: "user:reset_password",
      resource: "user",
      resourceId: userId,
      success: true,
    });
  }

  // ============================================================================
  // AUTHORIZATION
  // ============================================================================

  /**
   * Check if user has permission
   */
  async hasPermission(userId: string, permission: string): Promise<boolean> {
    const user = await this.userRepository.findById(userId);
    if (!user) return false;

    const permissions = await this.getPermissions(user.roleId);
    return permissions.includes(permission) || permissions.includes("*");
  }

  /**
   * Get all permissions for a role
   */
  async getPermissions(roleId: string): Promise<string[]> {
    const rolePermissions =
      await this.rolePermissionRepository.findByRoleId(roleId);
    return rolePermissions.map((rp) => rp.permission.name);
  }

  /**
   * Check if user can access resource
   */
  async canAccess(
    userId: string,
    resource: string,
    action: string,
  ): Promise<boolean> {
    const permission = `${resource}:${action}`;
    return this.hasPermission(userId, permission);
  }

  // ============================================================================
  // SESSION MANAGEMENT
  // ============================================================================

  /**
   * Create new session
   */
  private async createSession(
    userId: string,
    branchId: string,
    deviceInfo?: DeviceInfo,
  ): Promise<Session> {
    const token = this.generateSessionToken();
    const expiresAt = new Date(Date.now() + this.SESSION_DURATION);

    return this.sessionRepository.create({
      userId,
      branchId,
      token,
      expiresAt,
      deviceId: deviceInfo?.deviceId,
      deviceName: deviceInfo?.deviceName,
      ipAddress: deviceInfo?.ipAddress,
      userAgent: deviceInfo?.userAgent,
    });
  }

  /**
   * Deactivate session
   */
  private async deactivateSession(token: string): Promise<void> {
    await this.sessionRepository.updateByToken(token, { isActive: false });
  }

  /**
   * Update session last activity
   */
  private async updateSessionActivity(sessionId: string): Promise<void> {
    await this.sessionRepository.update(sessionId, {
      lastActivityAt: new Date(),
    });
  }

  /**
   * Invalidate all sessions for a user
   */
  private async invalidateAllUserSessions(userId: string): Promise<void> {
    await this.sessionRepository.deactivateAllForUser(userId);
  }

  /**
   * Cleanup expired sessions (run periodically)
   */
  async cleanupExpiredSessions(): Promise<number> {
    return this.sessionRepository.deleteExpired();
  }

  // ============================================================================
  // SECURITY HELPERS
  // ============================================================================

  /**
   * Handle failed login attempt
   */
  private async handleFailedLogin(userId: string): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) return;

    const attempts = user.failedLoginAttempts + 1;

    if (attempts >= this.MAX_FAILED_ATTEMPTS) {
      // Lock account
      await this.userRepository.update(userId, {
        failedLoginAttempts: attempts,
        lockedUntil: new Date(Date.now() + this.LOCKOUT_DURATION),
      });

      await this.auditService.log({
        userId,
        action: "user:account_locked",
        resource: "user",
        resourceId: userId,
        details: JSON.stringify({ attempts }),
        success: false,
      });
    } else {
      await this.userRepository.update(userId, {
        failedLoginAttempts: attempts,
      });
    }
  }

  /**
   * Reset failed login attempts
   */
  private async resetFailedAttempts(userId: string): Promise<void> {
    await this.userRepository.update(userId, {
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
  }

  /**
   * Update last login timestamp
   */
  private async updateLastLogin(
    userId: string,
    ipAddress?: string,
  ): Promise<void> {
    await this.userRepository.update(userId, {
      lastLoginAt: new Date(),
      lastLoginIp: ipAddress,
    });
  }

  /**
   * Generate secure session token
   */
  private generateSessionToken(): string {
    return randomBytes(32).toString("hex");
  }

  /**
   * Validate password strength
   */
  private validatePassword(password: string): void {
    if (password.length < 8) {
      throw new ValidationError("Password must be at least 8 characters");
    }
    // Add more rules as needed
  }

  /**
   * Validate PIN format
   */
  private validatePin(pin: string): void {
    if (!/^\d{4,6}$/.test(pin)) {
      throw new ValidationError("PIN must be 4-6 digits");
    }
  }

  /**
   * Remove sensitive fields from user object
   */
  private sanitizeUser(user: User): SafeUser {
    const { passwordHash, pin, ...safe } = user;
    return safe;
  }

  /**
   * Find user by username or email
   */
  private async findUserByUsernameOrEmail(
    usernameOrEmail: string,
  ): Promise<User | null> {
    return this.userRepository.findByUsernameOrEmail(usernameOrEmail);
  }

  /**
   * Find user by PIN (branch-specific)
   */
  private async findUserByPin(
    pin: string,
    branchId: string,
  ): Promise<User | null> {
    const users = await this.userRepository.findByBranch(branchId);

    for (const user of users) {
      if (user.pin && (await bcrypt.compare(pin, user.pin))) {
        return user;
      }
    }

    return null;
  }
}
```

---

#### AuditService

```typescript
/**
 * AuditService
 * Handles audit logging for compliance and security tracking
 */
export class AuditService {
  /**
   * Log an action to audit trail
   */
  async log(entry: AuditLogEntry): Promise<void> {
    await this.auditLogRepository.create({
      ...entry,
      timestamp: new Date(),
    });

    // Emit event for real-time monitoring
    this.eventBus.emit("audit:log", entry);
  }

  /**
   * Query audit logs
   */
  async query(filters: AuditLogFilters): Promise<AuditLog[]> {
    return this.auditLogRepository.findByFilters(filters);
  }

  /**
   * Get audit logs for a user
   */
  async getUserAuditLogs(
    userId: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<AuditLog[]> {
    return this.auditLogRepository.findByUser(userId, startDate, endDate);
  }

  /**
   * Get audit logs for a resource
   */
  async getResourceAuditLogs(
    resource: string,
    resourceId: string,
  ): Promise<AuditLog[]> {
    return this.auditLogRepository.findByResource(resource, resourceId);
  }

  /**
   * Archive old audit logs (for storage management)
   * Exports to file and optionally deletes from database
   */
  async archiveOldLogs(
    olderThan: Date,
    exportPath: string,
    deleteAfterExport: boolean = false,
  ): Promise<number> {
    const logs = await this.auditLogRepository.findOlderThan(olderThan);

    // Export to JSON file
    await this.exportToFile(logs, exportPath);

    if (deleteAfterExport) {
      return this.auditLogRepository.deleteOlderThan(olderThan);
    }

    return logs.length;
  }

  /**
   * Generate compliance report
   */
  async generateComplianceReport(
    startDate: Date,
    endDate: Date,
  ): Promise<ComplianceReport> {
    const logs = await this.auditLogRepository.findByDateRange(
      startDate,
      endDate,
    );

    return {
      totalActions: logs.length,
      failedActions: logs.filter((l) => !l.success).length,
      userActions: this.groupByUser(logs),
      resourceActions: this.groupByResource(logs),
      criticalActions: logs.filter((l) => this.isCriticalAction(l.action)),
    };
  }

  private isCriticalAction(action: string): boolean {
    const criticalActions = [
      "user:create",
      "user:delete",
      "user:reset_password",
      "inventory:adjust",
      "sale:void",
      "transfer:cancel",
    ];
    return criticalActions.includes(action);
  }
}
```

---

### 🔐 Permission System

#### Permission Definitions

```typescript
/**
 * Comprehensive permission list for pharmacy POS
 */
export const PERMISSIONS = {
  // User management
  USER_CREATE: "user:create",
  USER_READ: "user:read",
  USER_UPDATE: "user:update",
  USER_DELETE: "user:delete",
  USER_RESET_PASSWORD: "user:reset_password",

  // Role management
  ROLE_CREATE: "role:create",
  ROLE_READ: "role:read",
  ROLE_UPDATE: "role:update",
  ROLE_DELETE: "role:delete",

  // Sales
  SALE_CREATE: "sale:create",
  SALE_READ: "sale:read",
  SALE_VOID: "sale:void",
  SALE_REFUND: "sale:refund",
  SALE_DISCOUNT: "sale:discount",

  // Inventory
  INVENTORY_READ: "inventory:read",
  INVENTORY_ADJUST: "inventory:adjust",
  INVENTORY_TRANSFER: "inventory:transfer",
  INVENTORY_RECEIVE: "inventory:receive",

  // Products
  PRODUCT_CREATE: "product:create",
  PRODUCT_READ: "product:read",
  PRODUCT_UPDATE: "product:update",
  PRODUCT_DELETE: "product:delete",

  // Customers
  CUSTOMER_CREATE: "customer:create",
  CUSTOMER_READ: "customer:read",
  CUSTOMER_UPDATE: "customer:update",
  CUSTOMER_DELETE: "customer:delete",

  // Reports
  REPORT_SALES: "report:sales",
  REPORT_INVENTORY: "report:inventory",
  REPORT_AUDIT: "report:audit",
  REPORT_FINANCIAL: "report:financial",

  // Settings
  SETTINGS_READ: "settings:read",
  SETTINGS_UPDATE: "settings:update",

  // Audit
  AUDIT_READ: "audit:read",
  AUDIT_EXPORT: "audit:export",

  // Wildcard (admin only)
  ALL: "*",
} as const;

/**
 * Default role permissions
 */
export const DEFAULT_ROLE_PERMISSIONS = {
  ADMIN: [PERMISSIONS.ALL],

  MANAGER: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_CREATE,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.SALE_CREATE,
    PERMISSIONS.SALE_READ,
    PERMISSIONS.SALE_VOID,
    PERMISSIONS.SALE_REFUND,
    PERMISSIONS.SALE_DISCOUNT,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_ADJUST,
    PERMISSIONS.INVENTORY_TRANSFER,
    PERMISSIONS.INVENTORY_RECEIVE,
    PERMISSIONS.PRODUCT_CREATE,
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.PRODUCT_UPDATE,
    PERMISSIONS.CUSTOMER_CREATE,
    PERMISSIONS.CUSTOMER_READ,
    PERMISSIONS.CUSTOMER_UPDATE,
    PERMISSIONS.REPORT_SALES,
    PERMISSIONS.REPORT_INVENTORY,
    PERMISSIONS.REPORT_FINANCIAL,
    PERMISSIONS.SETTINGS_READ,
    PERMISSIONS.AUDIT_READ,
  ],

  PHARMACIST: [
    PERMISSIONS.SALE_CREATE,
    PERMISSIONS.SALE_READ,
    PERMISSIONS.SALE_DISCOUNT,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_RECEIVE,
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.CUSTOMER_CREATE,
    PERMISSIONS.CUSTOMER_READ,
    PERMISSIONS.CUSTOMER_UPDATE,
    PERMISSIONS.REPORT_SALES,
    PERMISSIONS.REPORT_INVENTORY,
  ],

  CASHIER: [
    PERMISSIONS.SALE_CREATE,
    PERMISSIONS.SALE_READ,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.CUSTOMER_READ,
  ],
};
```

---

### 🎨 UI/UX Design

#### User Flows

**1. Initial Login**

```
User Flow:
1. Launch app → Login screen
2. Enter username/email and password
3. Select branch (if user has access to multiple)
4. Click "Login"
5. If mustChangePassword → Force password change screen
6. Redirect to POS/Dashboard
```

**2. PIN Quick Switch (POS)**

```
Cashier Flow:
1. Click user avatar/name in header
2. Quick switch dialog appears
3. Enter 4-6 digit PIN
4. Instant switch to new user
5. Previous session ends, new session starts
6. Cart/state preserved (optional)
```

**3. Session Timeout**

```
Idle User Flow:
1. User inactive for X minutes
2. Warning dialog: "Session expiring in 60 seconds"
3. Options: "Stay Logged In" or "Logout"
4. If no action → Auto logout
5. Redirect to login screen
```

**4. Password Change**

```
User Flow:
1. Navigate to Profile → Change Password
2. Enter current password
3. Enter new password (with strength indicator)
4. Confirm new password
5. Submit → All sessions invalidated
6. Redirect to login
```

#### Screen Mockups

**Login Screen**

- App logo/branding
- Username/email input
- Password input (with show/hide toggle)
- Branch selector (if multi-branch)
- "Remember me" checkbox (optional)
- "Login" button
- "Forgot password?" link
- Version number in footer

**Quick Switch Dialog**

- Current user info (name, role)
- PIN pad (0-9 digits)
- "Switch User" button
- "Cancel" button
- Recent users list (optional, for faster selection)

**User Management Screen**

- User list table:
  - Name, Username, Email, Role, Branch, Status, Last Login, Actions
- Filters: Role, Branch, Status
- Search by name/username/email
- Actions: Add User, Edit, Reset Password, Deactivate, View Audit Log

**Role Management Screen**

- Role list with hierarchy
- Permission matrix (roles × permissions)
- Add/Edit role dialog
- Cannot delete system roles

---

### 🔒 Security Best Practices

#### Password Security

```typescript
// Password requirements
const PASSWORD_RULES = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialChar: false, // Optional for POS
  preventCommonPasswords: true,
  preventUserInfo: true, // No username/email in password
};

// Password hashing
const BCRYPT_ROUNDS = 12; // Balance security vs performance
// Alternative: Argon2 (more secure, slower)
```

#### Session Security

```typescript
// Session configuration
const SESSION_CONFIG = {
  duration: 8 * 60 * 60 * 1000, // 8 hours
  inactivityTimeout: 30 * 60 * 1000, // 30 minutes
  renewOnActivity: true,
  singleDeviceOnly: false, // Allow multiple devices
  secureTokens: true, // HTTPS only in production
};
```

#### Audit Logging

```typescript
// What to log
const AUDIT_ACTIONS = {
  // Always log
  CRITICAL: [
    "user:login",
    "user:logout",
    "user:create",
    "user:delete",
    "user:reset_password",
    "sale:void",
    "sale:refund",
    "inventory:adjust",
  ],

  // Log on failure
  SECURITY: ["user:login_failed", "user:account_locked", "permission:denied"],

  // Optional (configurable)
  OPERATIONAL: ["sale:create", "product:update", "customer:create"],
};
```

---

### 📊 Middleware & Interceptors

#### Authentication Middleware

```typescript
/**
 * Authentication middleware for oRPC
 * Validates session token and attaches user to context
 */
export const authMiddleware = os.middleware(async ({ context, next }) => {
  const token = context.headers?.["authorization"]?.replace("Bearer ", "");

  if (!token) {
    throw new UnauthorizedError("No authentication token provided");
  }

  const session = await authService.validateSession(token);

  if (!session) {
    throw new UnauthorizedError("Invalid or expired session");
  }

  const user = await userRepository.findById(session.userId);

  if (!user || !user.isActive) {
    throw new UnauthorizedError("User not found or inactive");
  }

  // Attach to context
  return next({
    context: {
      ...context,
      user,
      session,
    },
  });
});
```

#### Authorization Middleware

```typescript
/**
 * Authorization middleware factory
 * Checks if user has required permission
 */
export const requirePermission = (permission: string) => {
  return os.middleware(async ({ context, next }) => {
    const { user } = context;

    if (!user) {
      throw new UnauthorizedError("Not authenticated");
    }

    const hasPermission = await authService.hasPermission(user.id, permission);

    if (!hasPermission) {
      await auditService.log({
        userId: user.id,
        action: "permission:denied",
        resource: "permission",
        details: JSON.stringify({ required: permission }),
        success: false,
      });

      throw new ForbiddenError(`Permission denied: ${permission}`);
    }

    return next({ context });
  });
};

// Usage in router
export const userRouter = os.router({
  createUser: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.USER_CREATE))
    .input(createUserSchema)
    .output(userSchema)
    .handler(async ({ input, context }) => {
      return authService.createUser(input);
    }),
});
```

#### Audit Logging Middleware

```typescript
/**
 * Audit logging middleware
 * Automatically logs all API calls
 */
export const auditMiddleware = os.middleware(
  async ({ context, next, path }) => {
    const startTime = Date.now();
    const { user, session } = context;

    try {
      const result = await next({ context });

      // Log successful action
      await auditService.log({
        userId: user?.id,
        username: user?.username,
        branchId: session?.branchId,
        action: path,
        resource: path.split(".")[0] || "unknown",
        success: true,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });

      return result;
    } catch (error) {
      // Log failed action
      await auditService.log({
        userId: user?.id,
        username: user?.username,
        branchId: session?.branchId,
        action: path,
        resource: path.split(".")[0] || "unknown",
        success: false,
        errorMessage: error.message,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });

      throw error;
    }
  },
);
```

---

## [EXECUTE] - Implementation Plan

### ✨ Top Picks (Confidence-Weighted)

#### 1. Core Authentication System (MUST HAVE)

**Confidence: 95%**

**Why it stands out:** Foundation for all security, proven patterns (bcrypt + JWT), essential for production

**Key assumptions:**

- Username/password authentication is sufficient initially
- 8-hour session duration is acceptable for pharmacy POS
- Local SQLite storage is secure enough (Electron safeStorage for sensitive data)
- Single-branch users (multi-branch access is edge case)

**What would change this:**

- If biometric authentication is required (fingerprint/face)
- If SSO/LDAP integration is needed
- If sessions must persist across app restarts
- If multi-factor authentication (MFA) is required

**Alternative if <80%:** Start with basic password auth, add advanced features later

**Implementation:**

1. Add database schema (User, Role, Permission, Session models)
2. Implement AuthService with login/logout/validateSession
3. Add bcrypt password hashing
4. Create JWT session tokens
5. Build login UI
6. Add authentication middleware to oRPC
7. Implement session validation on app startup

**First PR:** "feat: Add authentication schema and basic login"

---

#### 2. Role-Based Access Control (MUST HAVE)

**Confidence: 90%**

**Why it stands out:** Critical for pharmacy compliance, prevents unauthorized actions, clear separation of duties

**Key assumptions:**

- Four roles are sufficient (Admin, Manager, Pharmacist, Cashier)
- Permissions are resource-based (resource:action pattern)
- Role hierarchy is linear (Admin > Manager > Pharmacist > Cashier)
- Permissions are checked at API level (not just UI)

**What would change this:**

- If custom roles are needed per branch
- If permission inheritance is more complex
- If temporary permission elevation is required
- If audit approval workflows are needed

**Alternative if <80%:** Start with role-only checks (no granular permissions), add permission system later

**Implementation:**

1. Add Role, Permission, RolePermission models
2. Define permission constants
3. Implement PermissionService
4. Add requirePermission middleware
5. Seed default roles and permissions
6. Build role management UI
7. Add permission checks to all sensitive operations

**First PR:** "feat: Add RBAC with roles and permissions"

---

#### 3. PIN-Based Quick Switch (SHOULD HAVE)

**Confidence: 85%**

**Why it stands out:** Huge UX win for POS, common in retail, fast cashier switching without full logout

**Key assumptions:**

- 4-6 digit PIN is sufficient security
- PINs are branch-specific (same PIN can exist in different branches)
- Quick switch preserves cart state (optional)
- No PIN lockout (only password has lockout)

**What would change this:**

- If PINs must be globally unique
- If PIN lockout is required for security
- If biometric quick switch is preferred
- If cart state must be cleared on switch

**Alternative if <80%:** Skip quick switch initially, use full logout/login

**Implementation:**

1. Add PIN field to User model (hashed)
2. Implement quickSwitch method in AuthService
3. Build PIN pad UI component
4. Add quick switch dialog to header
5. Implement PIN validation
6. Add audit logging for quick switches
7. Optional: Preserve cart state across switches

**First PR:** "feat: Add PIN-based quick switch for POS"

---

#### 4. Audit Trail System (MUST HAVE)

**Confidence: 95%**

**Why it stands out:** Pharmacy compliance requirement, security monitoring, forensic analysis

**Key assumptions:**

- Audit logs are immutable (never updated/deleted)
- All critical actions are logged automatically
- Logs include who/what/when/where
- Logs are stored in database (not just files)
- Archive strategy for old logs (export + optional delete)

**What would change this:**

- If real-time monitoring dashboard is required
- If logs must be encrypted
- If logs must be sent to external SIEM
- If blockchain-based immutability is required

**Alternative if <80%:** Start with basic logging, add advanced features later

**Implementation:**

1. Add AuditLog model
2. Implement AuditService
3. Add audit middleware to oRPC
4. Emit audit events via EventBus
5. Build audit log viewer UI
6. Implement log archival
7. Add compliance report generation

**First PR:** "feat: Add audit trail system"

---

#### 5. Session Management (MUST HAVE)

**Confidence: 90%**

**Why it stands out:** Security requirement, prevents unauthorized access, handles timeouts gracefully

**Key assumptions:**

- 30-minute inactivity timeout is acceptable
- Session warning appears 60 seconds before timeout
- Sessions are device-specific (can have multiple active)
- Sessions survive app restart (stored in database)

**What would change this:**

- If single-device-only sessions are required
- If sessions must expire on app close
- If session sharing across devices is needed
- If offline sessions need special handling

**Alternative if <80%:** Start with basic session validation, add timeout/warning later

**Implementation:**

1. Add Session model
2. Implement session creation/validation/expiration
3. Add session cleanup job (periodic)
4. Build session timeout warning dialog
5. Add "Stay Logged In" functionality
6. Implement multi-device session tracking
7. Add session management UI (view/revoke sessions)

**First PR:** "feat: Add session management with timeout"

---

### 📊 Impact Assessment

**Affected Areas:**

- Database: New tables (User, Role, Permission, RolePermission, Session, AuditLog, PasswordResetToken)
- Services: New AuthService, AuditService, PermissionService
- API: New authRouter, userRouter, auditRouter, middleware (auth, permission, audit)
- Electron: Secure credential storage, session persistence
- UI: Login screen, user management, role management, quick switch dialog, session timeout warning
- State: New auth store (Zustand) for current user/session

**New Extension Points:**

- Authentication providers (future: SSO, LDAP, OAuth)
- Permission rules engine (custom permission logic)
- Audit event hooks (real-time monitoring, alerts)
- Session lifecycle hooks (onCreate, onExpire, onRenew)

**Risks & Solutions:**

- **Risk:** Password storage vulnerability
  - **Solution:** Use bcrypt with 12 rounds, never log passwords, use Electron safeStorage
- **Risk:** Session hijacking
  - **Solution:** Secure tokens, HTTPS in production, session device binding
- **Risk:** Audit log storage growth
  - **Solution:** Implement archival strategy, compress old logs, optional deletion after export
- **Risk:** Offline authentication failure
  - **Solution:** Cache credentials locally (encrypted), allow offline login with cached creds
- **Risk:** Permission bypass via direct database access
  - **Solution:** Encrypt database, file system permissions, audit all database changes

**Refactoring Needs:**

- Add authentication context to all API handlers
- Wrap all sensitive operations with permission checks
- Add audit logging to existing services (sales, inventory, etc.)
- Update UI to show/hide features based on permissions
- Add loading states for authentication checks

---

### ⚡ Next Move

**Phase 1: Core Auth (Week 1-2)**

1. Add database schema (User, Role, Permission, Session)
2. Implement AuthService (login, logout, validateSession)
3. Add bcrypt password hashing
4. Build login UI
5. Add authentication middleware
6. Seed default admin user

**Phase 2: RBAC (Week 2-3)**

1. Implement PermissionService
2. Add requirePermission middleware
3. Seed default roles and permissions
4. Build role management UI
5. Add permission checks to existing operations
6. Update UI based on permissions

**Phase 3: Audit & Session (Week 3-4)**

1. Implement AuditService
2. Add audit middleware
3. Build audit log viewer
4. Implement session timeout
5. Add session warning dialog
6. Build session management UI

**Phase 4: Quick Switch & Polish (Week 4-5)**

1. Add PIN support to User model
2. Implement quickSwitch method
3. Build PIN pad UI
4. Add quick switch dialog
5. Implement password change flow
6. Add user profile screen

**First Spike:** "Evaluate bcrypt vs Argon2 for password hashing"

- Benchmark performance on target hardware
- Test memory usage
- Measure login time impact
- Choose based on security/performance trade-off

---

## 📝 API Endpoints

### Auth Router

```typescript
export const authRouter = os.router({
  // Authentication
  login: os
    .input(loginSchema)
    .output(loginResultSchema)
    .handler(async ({ input }) => {
      return authService.login(
        input.usernameOrEmail,
        input.password,
        input.branchId,
        input.deviceInfo,
      );
    }),

  logout: os
    .use(authMiddleware)
    .input(z.object({ token: z.string() }))
    .handler(async ({ input }) => {
      await authService.logout(input.token);
      return { success: true };
    }),

  quickSwitch: os
    .use(authMiddleware)
    .input(quickSwitchSchema)
    .output(quickSwitchResultSchema)
    .handler(async ({ input, context }) => {
      return authService.quickSwitch(input.pin, context.session.token);
    }),

  validateSession: os
    .input(z.object({ token: z.string() }))
    .output(sessionSchema.nullable())
    .handler(async ({ input }) => {
      return authService.validateSession(input.token);
    }),

  refreshSession: os
    .use(authMiddleware)
    .output(z.object({ token: z.string(), expiresAt: z.string() }))
    .handler(async ({ context }) => {
      return authService.refreshSession(context.session.token);
    }),

  // Password management
  changePassword: os
    .use(authMiddleware)
    .input(changePasswordSchema)
    .handler(async ({ input, context }) => {
      await authService.changePassword(
        context.user.id,
        input.currentPassword,
        input.newPassword,
      );
      return { success: true };
    }),

  setPin: os
    .use(authMiddleware)
    .input(z.object({ pin: z.string() }))
    .handler(async ({ input, context }) => {
      await authService.setPin(context.user.id, input.pin);
      return { success: true };
    }),

  resetPassword: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.USER_RESET_PASSWORD))
    .input(z.object({ userId: z.string(), newPassword: z.string() }))
    .handler(async ({ input }) => {
      await authService.resetPassword(input.userId, input.newPassword);
      return { success: true };
    }),

  // Session management
  getSessions: os
    .use(authMiddleware)
    .output(z.array(sessionSchema))
    .handler(async ({ context }) => {
      return authService.getUserSessions(context.user.id);
    }),

  revokeSession: os
    .use(authMiddleware)
    .input(z.object({ sessionId: z.string() }))
    .handler(async ({ input, context }) => {
      await authService.revokeSession(input.sessionId, context.user.id);
      return { success: true };
    }),
});
```

### User Router

```typescript
export const userRouter = os.router({
  // User CRUD
  createUser: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.USER_CREATE))
    .input(createUserSchema)
    .output(userSchema)
    .handler(async ({ input }) => {
      return authService.createUser(input);
    }),

  getUsers: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.USER_READ))
    .input(getUsersSchema)
    .output(z.array(userSchema))
    .handler(async ({ input }) => {
      return userService.getUsers(input.filters);
    }),

  getUserById: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.USER_READ))
    .input(z.object({ id: z.string() }))
    .output(userSchema.nullable())
    .handler(async ({ input }) => {
      return userService.getUserById(input.id);
    }),

  updateUser: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.USER_UPDATE))
    .input(updateUserSchema)
    .output(userSchema)
    .handler(async ({ input }) => {
      return authService.updateUser(input.id, input.data);
    }),

  deleteUser: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.USER_DELETE))
    .input(z.object({ id: z.string() }))
    .handler(async ({ input }) => {
      await userService.deleteUser(input.id);
      return { success: true };
    }),

  // Current user
  getCurrentUser: os
    .use(authMiddleware)
    .output(userSchema)
    .handler(async ({ context }) => {
      return context.user;
    }),

  updateProfile: os
    .use(authMiddleware)
    .input(updateProfileSchema)
    .output(userSchema)
    .handler(async ({ input, context }) => {
      return userService.updateProfile(context.user.id, input);
    }),
});
```

### Audit Router

```typescript
export const auditRouter = os.router({
  // Query audit logs
  getAuditLogs: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.AUDIT_READ))
    .input(auditLogFiltersSchema)
    .output(z.array(auditLogSchema))
    .handler(async ({ input }) => {
      return auditService.query(input);
    }),

  getUserAuditLogs: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.AUDIT_READ))
    .input(
      z.object({
        userId: z.string(),
        startDate: z.string().nullable(),
        endDate: z.string().nullable(),
      }),
    )
    .output(z.array(auditLogSchema))
    .handler(async ({ input }) => {
      return auditService.getUserAuditLogs(
        input.userId,
        input.startDate ? new Date(input.startDate) : undefined,
        input.endDate ? new Date(input.endDate) : undefined,
      );
    }),

  getResourceAuditLogs: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.AUDIT_READ))
    .input(z.object({ resource: z.string(), resourceId: z.string() }))
    .output(z.array(auditLogSchema))
    .handler(async ({ input }) => {
      return auditService.getResourceAuditLogs(
        input.resource,
        input.resourceId,
      );
    }),

  // Export audit logs
  exportAuditLogs: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.AUDIT_EXPORT))
    .input(
      z.object({
        startDate: z.string(),
        endDate: z.string(),
        format: z.enum(["json", "csv"]),
      }),
    )
    .output(z.object({ filePath: z.string() }))
    .handler(async ({ input }) => {
      return auditService.exportLogs(
        new Date(input.startDate),
        new Date(input.endDate),
        input.format,
      );
    }),

  // Compliance report
  generateComplianceReport: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.AUDIT_READ))
    .input(z.object({ startDate: z.string(), endDate: z.string() }))
    .output(complianceReportSchema)
    .handler(async ({ input }) => {
      return auditService.generateComplianceReport(
        new Date(input.startDate),
        new Date(input.endDate),
      );
    }),
});
```

---

## 🧪 Testing Strategy

### Unit Tests

- Password hashing/verification
- Session token generation
- Permission checking logic
- PIN validation
- Failed login attempt handling
- Session expiration logic

### Integration Tests

- Login flow (success/failure)
- Quick switch flow
- Session timeout and renewal
- Permission enforcement
- Audit log creation
- Multi-device sessions

### Security Tests

- SQL injection attempts
- XSS attempts
- Brute force login attempts
- Session hijacking attempts
- Permission bypass attempts
- Audit log tampering attempts

### E2E Tests

- Complete login → work → logout flow
- Quick switch between users
- Session timeout warning and renewal
- Password change flow
- User creation and role assignment
- Audit log viewing and export

---

## 📚 Documentation Needs

1. **User Guide:** How to login, change password, use quick switch
2. **Admin Guide:** User management, role management, audit log review
3. **Security Policy:** Password requirements, session policies, audit retention
4. **API Documentation:** Auth endpoints, middleware usage, permission list
5. **Compliance Guide:** Audit trail requirements, report generation, data retention

---

## ✅ Success Metrics

- Login success rate (target: >99%)
- Average login time (target: <2 seconds)
- Quick switch adoption rate (target: >80% of cashiers)
- Session timeout incidents (target: <5% of sessions)
- Failed login attempts (monitor for brute force)
- Audit log completeness (target: 100% of critical actions)
- Permission denial rate (monitor for misconfiguration)

---

## 🔮 Future Enhancements

1. **Multi-Factor Authentication (MFA):** SMS/email codes, authenticator apps
2. **Biometric Authentication:** Fingerprint, face recognition
3. **SSO Integration:** LDAP, Active Directory, OAuth providers
4. **Advanced Audit:** Real-time monitoring dashboard, anomaly detection
5. **Blockchain Audit Trail:** Immutable, tamper-proof audit logs
6. **Temporary Permissions:** Time-limited permission elevation
7. **Approval Workflows:** Multi-step approval for sensitive actions
8. **Geofencing:** Restrict login to specific locations
9. **Device Trust:** Trusted device management, device fingerprinting
10. **Security Dashboard:** Failed login attempts, active sessions, permission usage

---

_Document created: 2026-03-16_
_Last updated: 2026-03-16_
_Status: Design Complete - Ready for Implementation_
