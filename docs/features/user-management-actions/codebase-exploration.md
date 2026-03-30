# User Management Actions - Codebase Exploration

**Status:** ✅ Phase 2 Complete  
**Created:** 2026-03-19  
**Product Architect:** Kiro AI  
**Domain:** Pharmacy POS - User Management

---

## Executive Summary

The codebase is **well-prepared** for implementing enhanced user management actions. All foundational systems are in place:

✅ **Audit logging** - Fully implemented, immutable, indexed  
✅ **Session management** - Complete with device tracking  
✅ **Permission system** - RBAC with UI/API guards  
✅ **Service architecture** - Three-layer pattern with error handling  
✅ **UI patterns** - TanStack Table, dialogs, dropdown menus

**Confidence Level:** 95% - Can proceed directly to implementation with minimal architectural changes.

---

## 1. Audit Logging System

### Schema Definition

**Location:** `packages/db/prisma/schema/audit.prisma`

```prisma
model AuditLog {
    id           String   @id @default(uuid())
    userId       String? // Nullable for system actions
    username     String? // Denormalized for performance
    branchId     String?
    action       String // e.g., "user:login", "sale:create"
    resource     String // e.g., "user", "sale", "inventory"
    resourceId   String? // ID of affected resource
    details      String? // JSON string with additional details
    ipAddress    String?
    userAgent    String?
    success      Boolean  @default(true)
    errorMessage String?
    timestamp    DateTime @default(now())

    // Comprehensive indexes for fast queries
    @@index([userId, timestamp]) // User activity timeline
    @@index([branchId, timestamp]) // Branch activity timeline
    @@index([resource, resourceId]) // Resource audit trail
    @@index([action, success]) // Failed actions by type
}
```

**Key Features:**

- ✓ Immutable (no UPDATE or DELETE operations)
- ✓ Indexed for fast filtering by user, branch, action, timestamp
- ✓ Supports JSON details for complex action metadata
- ✓ Tracks both successful and failed actions

### Data Service

**Location:** `packages/db/src/services/AuditLogDataService.ts`

**Available Methods:**

```typescript
// Create audit log (immutable)
createAuditLog(data: Omit<AuditLog, "id" | "timestamp">): Promise<AuditLog>

// Query with filters
getAuditLogs(filters: {
  userId?: string;
  branchId?: string;
  action?: string;
  resource?: string;
  success?: boolean;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<AuditLog[]>
```

**Pattern to Follow:**

```typescript
// Example from UserService.createUser
await this.auditLogService.createAuditLog({
  userId: createdBy.userId,
  username: createdBy.username,
  branchId: user.staff?.branchId || null,
  action: "USER_CREATED",
  resource: "user",
  resourceId: user.id,
  details: JSON.stringify({
    username: user.username,
    staffId: user.staffId,
    roleId: user.roleId,
  }),
  ipAddress: createdBy.ipAddress,
  userAgent: null,
  success: true,
  errorMessage: null,
});
```

### Integration Points

**For "View Activity Log" Action:**

1. Add router endpoint: `userRouter.getActivityLog`
2. Call `auditLogService.getAuditLogs({ userId, limit, offset })`
3. Create UI component: `UserActivityLogDialog.tsx`
4. Display in paginated table with filters (date range, action type)

**For "Audit Trail Export" Action:**

1. Add router endpoint: `userRouter.exportAuditTrail`
2. Query audit logs with date range
3. Format as CSV/PDF
4. Return download link or file stream

---

## 2. Session Management

### Schema Definition

**Location:** `packages/db/prisma/schema/session.prisma`

```prisma
model Session {
    id             String   @id @default(uuid())
    userId         String
    branchId       String
    token          String   @unique
    deviceId       String? // Device identifier
    deviceName     String? // Human-readable device name
    ipAddress      String?
    userAgent      String?
    expiresAt      DateTime
    lastActivityAt DateTime @default(now())
    isActive       Boolean  @default(true)
    createdAt      DateTime @default(now())

    @@index([userId, isActive]) // Active sessions per user
    @@index([branchId, isActive]) // Active sessions per branch
}
```

**Key Features:**

- ✓ Tracks device ID and name (multi-device support)
- ✓ Stores IP address and user agent (security monitoring)
- ✓ Branch-scoped sessions (multi-branch support)
- ✓ Activity tracking for timeout detection

### Data Service

**Location:** `packages/db/src/services/SessionDataService.ts`

**Available Methods:**

```typescript
// Create new session
createSession(data: Omit<Session, "id" | "createdAt">): Promise<Session>

// Get session by token (with user data)
getSessionByToken(token: string): Promise<Session & { user: User } | null>

// Get active sessions for user
getActiveSessionsByUserId(userId: string): Promise<Session[]>

// Update session activity
updateSessionActivity(sessionId: string): Promise<Session | null>

// Invalidate session
invalidateSession(sessionId: string): Promise<Session | null>

// Invalidate all sessions for user
invalidateAllUserSessions(userId: string): Promise<number>

// Cleanup expired sessions
cleanupExpiredSessions(): Promise<number>
```

### Integration Points

**For "View Active Sessions" Action:**

1. Add router endpoint: `userRouter.getActiveSessions`
2. Call `sessionDataService.getActiveSessionsByUserId(userId)`
3. Create UI component: `UserActiveSessionsDialog.tsx`
4. Display table with: Device, IP, Branch, Last Activity, Created
5. Add "Revoke" button per session

**For "Revoke All Sessions" Action:**

1. Add router endpoint: `userRouter.revokeAllSessions`
2. Call `sessionDataService.invalidateAllUserSessions(userId)`
3. Log audit trail: `action: "USER_SESSIONS_REVOKED"`
4. Show toast: "All sessions revoked for user X"

**For "Lock/Unlock Account" Action:**

1. Update User.lockedUntil field
2. Call `sessionDataService.invalidateAllUserSessions(userId)` on lock
3. Log audit trail: `action: "USER_LOCKED"` or `"USER_UNLOCKED"`

---

## 3. Permission System

### Schema Definition

**Location:** `packages/db/prisma/schema/role.prisma`

```prisma
model Role {
    id          String   @id @default(uuid())
    name        String   @unique // ADMIN, MANAGER, PHARMACIST, CASHIER
    displayName String
    description String?
    level       Int // 1=Admin, 2=Manager, 3=Pharmacist, 4=Cashier
    isSystem    Boolean  @default(false)
    permissions RolePermission[]
}

model Permission {
    id          String   @id @default(uuid())
    name        String   @unique // resource:action format
    resource    String // e.g., "user", "sale", "inventory"
    action      String // e.g., "create", "read", "update", "delete"
    description String?
    roles       RolePermission[]

    @@unique([resource, action])
}

model RolePermission {
    id           String   @id @default(uuid())
    roleId       String
    permissionId String
    role         Role       @relation(...)
    permission   Permission @relation(...)

    @@unique([roleId, permissionId])
}
```

**Permission Format:** `resource:action`

- Examples: `user:create`, `user:read`, `user:update`, `user:delete`
- Special: `user:reset_password`, `user:view_activity`, `user:lock`, `user:unlock`

### UI-Level Permission Guard

**Location:** `apps/web/src/components/auth/PermissionGuard.tsx`

**Usage Pattern:**

```typescript
<PermissionGuard permission="user:update">
  <DropdownMenuItem onClick={() => handleEdit(user)}>
    <Edit className="w-4 h-4 mr-2" />
    Edit User
  </DropdownMenuItem>
</PermissionGuard>

<PermissionGuard permission="user:view_activity">
  <DropdownMenuItem onClick={() => handleViewActivity(user)}>
    <Activity className="w-4 h-4 mr-2" />
    View Activity Log
  </DropdownMenuItem>
</PermissionGuard>
```

**Features:**

- Single permission check: `permission="user:create"`
- Multiple permissions: `permissions={["user:create", "user:update"]} mode="any"`
- Fallback content: `fallback={<Button disabled>No Permission</Button>}`
- Zero visual footprint when hidden

### API-Level Permission Middleware

**Location:** `packages/api/src/server/middleware/requirePermission.ts`

**Usage Pattern:**

```typescript
// In router definition
viewActivityLog: authed
  .use(requirePermission("user:view_activity", permissionService, auditService))
  .input(z.object({ userId: z.string() }))
  .output(z.array(auditLogSchema))
  .handler(async ({ input }) => {
    return auditLogService.getAuditLogs({ userId: input.userId });
  });
```

**Features:**

- Automatic permission check before handler execution
- Audit logging of permission denials
- Type-safe permission strings
- Context includes user, permissions, IP address

### New Permissions to Add

**File:** `packages/db/prisma/data/permissions.csv`

```csv
name,resource,action,description
user:view_activity,user,view_activity,View user activity log
user:view_sessions,user,view_sessions,View user active sessions
user:revoke_sessions,user,revoke_sessions,Revoke user sessions
user:lock,user,lock,Lock user account
user:unlock,user,unlock,Unlock user account
user:force_password_change,user,force_password_change,Force user to change password
user:reset_lockout,user,reset_lockout,Reset failed login attempts
user:archive,user,archive,Archive user account
user:restore,user,restore,Restore archived user
user:change_role,user,change_role,Change user role
user:assign_branch,user,assign_branch,Assign user to branch
user:view_permissions,user,view_permissions,View user permissions
user:impersonate,user,impersonate,Impersonate user for support
```

**File:** `packages/db/prisma/data/role-permissions.csv`

Assign to roles based on hierarchy:

- **Admin:** All permissions
- **Manager:** view_activity, view_sessions, reset_lockout, change_role, assign_branch
- **Pharmacist:** None (read-only)
- **Cashier:** None (read-only)

---

## 4. User Management UI Patterns

### Current Implementation

**Location:** `apps/web/src/components/users/UserList.tsx`

**Tech Stack:**

- TanStack Table (`@tanstack/react-table`)
- Dropdown menu for actions
- Permission guards for action visibility
- Dialog components for modals
- Toast notifications for feedback

**Current Actions (3):**

```typescript
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="sm">⋮</Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <PermissionGuard permission="user:update">
      <DropdownMenuItem onClick={() => onEditUser(user)}>
        <Edit /> Edit User
      </DropdownMenuItem>
    </PermissionGuard>

    <PermissionGuard permission="user:reset_password">
      <DropdownMenuItem onClick={() => handleResetPassword(user.id)}>
        <Key /> Reset Password
      </DropdownMenuItem>
    </PermissionGuard>

    <PermissionGuard permission="user:delete">
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => setDeleteUserId(user.id)}>
        <Trash2 /> Delete User
      </DropdownMenuItem>
    </PermissionGuard>
  </DropdownMenuContent>
</DropdownMenu>
```

### Scaling to 15+ Actions

**Problem:** Current flat menu will become cluttered

**Solution:** Grouped submenus

```typescript
<DropdownMenu>
  <DropdownMenuTrigger>⋮</DropdownMenuTrigger>
  <DropdownMenuContent>
    {/* Quick Actions */}
    <PermissionGuard permission="user:update">
      <DropdownMenuItem>Edit User</DropdownMenuItem>
    </PermissionGuard>

    <DropdownMenuSeparator />

    {/* Activity & Audit Submenu */}
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Activity /> Activity & Audit
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <PermissionGuard permission="user:view_activity">
          <DropdownMenuItem>View Activity Log</DropdownMenuItem>
        </PermissionGuard>
        <PermissionGuard permission="user:view_sessions">
          <DropdownMenuItem>View Active Sessions</DropdownMenuItem>
        </PermissionGuard>
      </DropdownMenuSubContent>
    </DropdownMenuSub>

    {/* Security Submenu */}
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Shield /> Security
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <PermissionGuard permission="user:lock">
          <DropdownMenuItem>Lock Account</DropdownMenuItem>
        </PermissionGuard>
        <PermissionGuard permission="user:revoke_sessions">
          <DropdownMenuItem>Revoke All Sessions</DropdownMenuItem>
        </PermissionGuard>
      </DropdownMenuSubContent>
    </DropdownMenuSub>

    {/* Administrative Submenu */}
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Settings /> Administrative
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <PermissionGuard permission="user:archive">
          <DropdownMenuItem>Archive User</DropdownMenuItem>
        </PermissionGuard>
        <PermissionGuard permission="user:change_role">
          <DropdownMenuItem>Change Role</DropdownMenuItem>
        </PermissionGuard>
      </DropdownMenuSubContent>
    </DropdownMenuSub>

    <DropdownMenuSeparator />

    {/* Danger Zone */}
    <PermissionGuard permission="user:archive">
      <DropdownMenuItem className="text-destructive">
        <Trash2 /> Archive User
      </DropdownMenuItem>
    </PermissionGuard>
  </DropdownMenuContent>
</DropdownMenu>
```

### Dialog/Modal Patterns

**Existing Pattern:** `PasswordResetDialog.tsx`

```typescript
interface PasswordResetDialogProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  password: string;
}

export function PasswordResetDialog({ isOpen, onClose, username, password }: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Password Reset Successful</DialogTitle>
        </DialogHeader>
        {/* Content */}
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

**Pattern to Follow for New Actions:**

- `UserActivityLogDialog.tsx` - View activity log
- `UserActiveSessionsDialog.tsx` - View/revoke sessions
- `UserChangeRoleDialog.tsx` - Change role with confirmation
- `UserArchiveDialog.tsx` - Archive with confirmation

---

## 5. Service Architecture

### Three-Layer Pattern

```
UI Component (React)
    ↓ tRPC hook (useUsers, useResetPassword)
Router (tRPC endpoint)
    ↓ Permission middleware
Business Service (UserService)
    ↓ Business logic + audit logging
Data Service (UserDataService)
    ↓ Prisma ORM
Database (SQLite)
```

### Example Flow: Reset Password

**1. UI Component:**

```typescript
const resetPassword = useResetUserPassword();
await resetPassword.mutateAsync({ userId, newPassword });
```

**2. Router:**

```typescript
// packages/api/src/server/routers/userRouter.ts
resetPassword: authed
  .use(
    requirePermission("user:reset_password", permissionService, auditService),
  )
  .input(resetPasswordInputSchema)
  .output(z.object({ success: z.boolean() }))
  .handler(async ({ input, context }) => {
    const ctx = context as AuthenticatedContext;
    await userService.resetPassword(input.userId, input.newPassword, {
      userId: ctx.user.id,
      username: ctx.user.username,
      ipAddress: ctx.ipAddress || null,
    });
    return { success: true };
  });
```

**3. Business Service:**

```typescript
// packages/api/src/server/services/UserService.ts
async resetPassword(
  userId: string,
  newPassword: string,
  resetBy: ActionContext,
): Promise<void> {
  // Hash password
  const passwordHash = await this.authService.hashPassword(newPassword);

  // Update user
  await this.userDataService.updatePassword(userId, passwordHash, false);

  // Log audit trail
  await this.auditLogService.createAuditLog({
    userId: resetBy.userId,
    username: resetBy.username,
    action: "USER_PASSWORD_RESET",
    resource: "user",
    resourceId: userId,
    details: JSON.stringify({ resetBy: resetBy.username }),
    ipAddress: resetBy.ipAddress,
    success: true,
  });
}
```

**4. Data Service:**

```typescript
// packages/db/src/services/UserDataService.ts
async updatePassword(
  userId: string,
  passwordHash: string,
  clearMustChangePassword = true,
): Promise<User> {
  return this.prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      mustChangePassword: clearMustChangePassword ? false : undefined,
      updatedAt: new Date(),
    },
  });
}
```

### ActionContext Pattern

**Type Definition:**

```typescript
export type ActionContext = {
  userId: string;
  username: string;
  ipAddress: string | null;
};
```

**Usage:** Pass to all business service methods that modify data

- Enables audit logging of "who did what"
- Tracks IP address for security
- Consistent across all services

---

## 6. Similar Features (Reference Implementations)

### Transaction Viewing

**Location:** `apps/web/src/routes/_app/pos/-components/HeldTransactionsList.tsx`

**Pattern:**

- TanStack Table with columns
- Filter by date range, status, user
- Pagination (limit/offset)
- Action buttons per row
- Empty state component

**Reusable for:** View Activity Log, View Held Transactions

### Data Export

**Location:** Not yet implemented

**Recommendation:** Create utility at `packages/api/src/server/utils/exportUtils.ts`

```typescript
export function exportToCSV(data: any[], filename: string): string {
  // Convert to CSV format
  // Return download URL or file stream
}

export function exportToPDF(data: any[], template: string): Buffer {
  // Generate PDF using template
  // Return PDF buffer
}
```

### Filtered Tables

**Location:** `apps/web/src/components/users/UserList.tsx`

**Pattern:**

- Search input at top
- Filter state in component
- Client-side filtering for small datasets
- Server-side filtering for large datasets (audit logs)

---

## 7. Integration Points Summary

### Files to Create

**Schemas:**

- `packages/schema/src/user-actions.ts` - Input/output schemas for new actions

**Services:**

- No new services needed (reuse existing)

**Routers:**

- Extend `packages/api/src/server/routers/userRouter.ts` with new endpoints

**UI Components:**

- `apps/web/src/components/users/UserActivityLogDialog.tsx`
- `apps/web/src/components/users/UserActiveSessionsDialog.tsx`
- `apps/web/src/components/users/UserChangeRoleDialog.tsx`
- `apps/web/src/components/users/UserArchiveDialog.tsx`
- `apps/web/src/components/users/UserLockDialog.tsx`

**Hooks:**

- `packages/hooks/src/user/useUserActivityLog.ts`
- `packages/hooks/src/user/useUserActiveSessions.ts`
- `packages/hooks/src/user/useRevokeAllSessions.ts`
- `packages/hooks/src/user/useLockUser.ts`
- `packages/hooks/src/user/useUnlockUser.ts`
- `packages/hooks/src/user/useArchiveUser.ts`

### Files to Modify

**Permissions:**

- `packages/db/prisma/data/permissions.csv` - Add new permissions
- `packages/db/prisma/data/role-permissions.csv` - Assign to roles

**User List:**

- `apps/web/src/components/users/UserList.tsx` - Add new actions to dropdown

**Router:**

- `packages/api/src/server/routers/userRouter.ts` - Add new endpoints

---

## 8. Good Patterns to Follow

### ✓ GOOD: Permission-Gated Actions

```typescript
<PermissionGuard permission="user:view_activity">
  <DropdownMenuItem onClick={() => handleViewActivity(user)}>
    View Activity Log
  </DropdownMenuItem>
</PermissionGuard>
```

**Why:** Declarative, type-safe, prevents unauthorized access

### ✓ GOOD: Audit Logging on All Mutations

```typescript
await this.auditLogService.createAuditLog({
  userId: context.userId,
  action: "USER_LOCKED",
  resource: "user",
  resourceId: userId,
  details: JSON.stringify({ reason: "Manual lock by admin" }),
  success: true,
});
```

**Why:** Compliance requirement, immutable trail

### ✓ GOOD: Soft Delete (Archive)

```typescript
// Instead of hard delete
await this.userDataService.updateUser(userId, { isActive: false });
```

**Why:** Preserves audit trail, allows restoration

### ✓ GOOD: ActionContext for Tracking

```typescript
async lockUser(userId: string, lockedBy: ActionContext) {
  // Business logic
  // Audit logging with lockedBy context
}
```

**Why:** Tracks "who did what", enables accountability

### ✓ GOOD: Grouped Submenus

```typescript
<DropdownMenuSub>
  <DropdownMenuSubTrigger>Activity & Audit</DropdownMenuSubTrigger>
  <DropdownMenuSubContent>
    {/* Related actions grouped */}
  </DropdownMenuSubContent>
</DropdownMenuSub>
```

**Why:** Scales to 15+ actions without clutter

---

## 9. Anti-Patterns to Avoid

### ✗ BAD: Hard Delete Users

```typescript
await this.prisma.user.delete({ where: { id: userId } });
```

**Why:** Breaks audit trail, violates compliance, loses history

### ✗ BAD: No Audit Logging

```typescript
async lockUser(userId: string) {
  await this.userDataService.updateUser(userId, { lockedUntil: new Date() });
  // Missing audit log!
}
```

**Why:** No accountability, fails compliance audits

### ✗ BAD: Flat Menu with 15+ Actions

```typescript
<DropdownMenuContent>
  <DropdownMenuItem>Action 1</DropdownMenuItem>
  <DropdownMenuItem>Action 2</DropdownMenuItem>
  {/* ... 15 more items */}
</DropdownMenuContent>
```

**Why:** Poor UX, hard to find actions, overwhelming

### ✗ BAD: Missing Permission Checks

```typescript
<DropdownMenuItem onClick={() => handleDeleteUser(user)}>
  Delete User
</DropdownMenuItem>
```

**Why:** Security risk, unauthorized access

### ✗ BAD: Inline Permission Logic

```typescript
{user.role === "ADMIN" && (
  <DropdownMenuItem>Admin Action</DropdownMenuItem>
)}
```

**Why:** Not permission-based, hard to maintain, role !== permission

---

## 10. Confidence Assessment

### High Confidence (90-100%)

✅ **Audit Logging** - Fully implemented, just need UI  
✅ **Session Management** - Complete, ready for UI integration  
✅ **Permission System** - Mature, well-tested  
✅ **Service Architecture** - Consistent pattern across codebase  
✅ **UI Components** - Existing patterns to follow

### Medium Confidence (70-89%)

⚠️ **Export Functionality** - Need to implement CSV/PDF export utility  
⚠️ **Grouped Submenus** - Need to verify shadcn/ui supports nested menus

### Low Confidence (<70%)

None - All required infrastructure exists

---

## 11. Next Steps

**Phase 3: Relentless Interview** - Ask detailed questions about:

1. Exact behavior for each action (edge cases, error scenarios)
2. UI/UX preferences (modal vs drawer, table vs list)
3. Export format preferences (CSV vs PDF vs both)
4. Permission assignment strategy (which roles get which actions)
5. Audit log retention policy (how long to keep logs)

**Phase 4: Module Design** - Sketch out:

1. New router endpoints with input/output schemas
2. UI component hierarchy and props
3. Hook definitions and return types
4. Permission definitions and role assignments
5. Testing strategy for each module

**Phase 5: PRD Documentation** - Write comprehensive PRD with:

1. User stories (10-20+)
2. Implementation decisions with confidence levels
3. Testing requirements
4. Out of scope items
5. Further notes and risks

---

**Status:** ✅ Ready to proceed to Phase 3 (Relentless Interview)
