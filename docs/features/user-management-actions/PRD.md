# PRD: Enhanced User Management Actions

**Status:** ✅ Ready for Implementation  
**Priority:** P0 (Critical - Q2 Audit Requirement)  
**Timeline:** 6 weeks (3 phases × 2 weeks)  
**Owner:** Development Team  
**Stakeholders:** Pharmacy Managers, System Admins, Compliance Team

---

## Problem Statement

Pharmacy managers cannot effectively monitor or control user actions, leading to:

- 10-15 minute delays investigating "who did this transaction?"
- Delayed employee termination (security risk)
- No visibility into active sessions across devices
- Risk of deleting audit history with hard user deletion
- Daily support tickets for locked accounts

**Impact:** Compliance audit risk, operational inefficiency, security vulnerabilities.

---

## Solution

Implement 14 new user management actions across 3 phases, replacing current 3-action system with enterprise-grade user lifecycle management.

**Core Capabilities:**

1. **Visibility** - View activity logs, active sessions, permissions
2. **Control** - Lock/unlock, revoke sessions, force password changes
3. **Lifecycle** - Archive/restore users (soft delete)
4. **Efficiency** - Quick actions, bulk operations, exports

---

## Success Metrics

**Primary:**

- Investigation time: <2 min (from 10-15 min)
- Termination time: <1 min (from 5+ min)
- Lockout resolution: <30 sec (from password reset)
- Audit compliance: 100% action traceability

**Secondary:**

- Support tickets ("locked account"): -80%
- Support tickets ("who did this"): -90%
- Manager satisfaction: >4/5
- Action menu usability: No clutter with 15+ actions

---

## User Stories

### Phase 1: Critical Must-Haves (Sprint 1)

**US1:** As a manager, I want to view a user's activity log so I can investigate mistakes or fraud in <2 minutes.

**US2:** As an admin, I want to see all active sessions for a user so I can identify unauthorized access.

**US3:** As an admin, I want to revoke all sessions for a user so I can immediately terminate access when they leave.

**US4:** As an admin, I want to archive users instead of deleting them so audit trails are preserved.

**US5:** As a manager, I want to unlock a locked account so users can resume work without IT help.

### Phase 2: High Priority (Sprint 2)

**US6:** As an admin, I want to view login history so I can detect suspicious access patterns.

**US7:** As an admin, I want to lock a user account temporarily so I can investigate security concerns.

**US8:** As an admin, I want to force a password change so users update weak passwords.

**US9:** As an admin, I want to restore archived users so rehired employees can resume work.

**US10:** As a manager, I want to change a user's role so I can promote/demote staff quickly.

**US11:** As a manager, I want to assign users to different branches so I can manage staff rotation.

### Phase 3: Medium Priority (Sprint 3)

**US12:** As a manager, I want to view held transactions for a user so I can handle shift handoffs.

**US13:** As an admin, I want to export audit trails so I can provide compliance reports.

**US14:** As an admin, I want to view effective permissions for a user so I can debug access issues.

**US15:** As a manager, I want to transfer transaction ownership so I can reassign work when staff leave.

**US16:** As an admin, I want quick enable/disable toggles so I can manage user status efficiently.

### Phase 4: Future Enhancements

**US17:** As an admin, I want to impersonate users so I can debug permission issues.

**US18:** As an admin, I want to generate user performance reports so I can evaluate staff.

**US19:** As an admin, I want to set temporary role elevations so I can grant limited access.

**US20:** As an admin, I want bulk user operations so I can manage multiple users efficiently.

---

## Implementation Decisions

### Decision 1: Drawer-Based UI for Activity Log

**Approach:** Slide-in drawer from right side (not modal dialog)

**Confidence:** 95%

**Rationale:**

- Preserves context (user list remains visible)
- Faster investigation workflow
- Follows existing POS patterns (cart drawer)
- Better for frequent, quick lookups

**Assumptions:**

- Managers will use this action multiple times per day
- Investigation requires cross-referencing with user list
- Drawer can be resized if needed

**Would Change If:** User testing shows preference for full-page view

**Alternative:** Modal dialog (if drawer feels cramped)

---

### Decision 2: Grouped Submenus for Action Scaling

**Approach:** Organize 15+ actions into 4 submenus

**Confidence:** 90%

**Structure:**

```
⋮ Actions Menu
├── Edit User (top-level)
├── 📊 Activity & Audit ▶
│   ├── View Activity Log
│   ├── View Active Sessions
│   └── View Login History
├── 🔐 Security ▶
│   ├── Lock Account
│   ├── Unlock Account
│   ├── Revoke All Sessions
│   └── Force Password Change
├── 🛠️ Administrative ▶
│   ├── Change Role
│   ├── Assign to Branch
│   ├── View Permissions
│   └── Transfer Ownership
└── 📦 Archive User (danger zone)
```

**Rationale:**

- Prevents menu clutter (3 actions → 15+ actions)
- Logical grouping improves discoverability
- Scales to 20+ actions without redesign
- Follows desktop app conventions (nested menus)

**Assumptions:**

- Users can navigate 2-level menus efficiently
- Grouping is intuitive (activity vs security vs admin)
- shadcn/ui supports nested DropdownMenuSub

**Would Change If:** Nested menus prove confusing in user testing

**Alternative:** Action panel (separate sidebar with tabs)

---

### Decision 3: Server-Side Pagination for Audit Logs

**Approach:** Load 50 entries at a time, "Load More" button

**Confidence:** 95%

**Rationale:**

- Audit logs can grow to 100K+ entries per year
- Client-side filtering would freeze UI
- 50 entries covers 95% of investigations
- "Load More" is simpler than page numbers

**Assumptions:**

- Most investigations focus on recent activity (last 7 days)
- Users will apply date range filters for older data
- 50 entries load in <500ms

**Would Change If:** Performance testing shows 100 entries is still fast

**Alternative:** Infinite scroll (if "Load More" feels clunky)

---

### Decision 4: Soft Delete (Archive) Replaces Hard Delete

**Approach:** Remove "Delete User" action, replace with "Archive User"

**Confidence:** 100%

**Rationale:**

- Hard delete violates pharmacy compliance (breaks audit trail)
- Archived users can be restored (rehires, mistakes)
- Preserves all historical data (transactions, logs)
- Industry standard for regulated systems

**Assumptions:**

- Disk space is not a constraint (SQLite handles millions of rows)
- Archived users are hidden by default (toggle to show)
- No legal requirement to permanently delete user data

**Would Change If:** Never (compliance requirement)

**Alternative:** None (hard delete is not acceptable)

---

### Decision 5: Permission-Scoped Actions for Managers

**Approach:** Managers can only act on users in their branch

**Confidence:** 90%

**Rationale:**

- Follows principle of least privilege
- Prevents cross-branch interference
- Aligns with existing branch-scoped data model
- Simplifies permission logic

**Assumptions:**

- Branch managers don't need cross-branch access
- Multi-branch coordinators have separate role/permission
- Branch assignment is always set for users

**Would Change If:** Multi-branch workflows require cross-branch management

**Alternative:** Add `user:manage_all_branches` permission for coordinators

---

### Decision 6: No Optimistic Updates (Security-Critical)

**Approach:** Wait for server confirmation before updating UI

**Confidence:** 95%

**Rationale:**

- Security actions must be confirmed (revoke sessions, lock account)
- Audit logging must complete before UI update
- Offline-first architecture means no network latency
- Better to show loading state than incorrect state

**Assumptions:**

- Local SQLite operations complete in <100ms
- Users prefer accuracy over speed for security actions
- Loading spinners provide adequate feedback

**Would Change If:** User testing shows frustration with perceived slowness

**Alternative:** Optimistic updates for read-only actions (view activity log)

---

### Decision 7: Comprehensive Audit Logging (All Actions)

**Approach:** Log every action with actor, target, timestamp, IP, result

**Confidence:** 100%

**Rationale:**

- Compliance requirement (DEA, financial regulations)
- Enables "who did what" investigations
- Immutable audit trail (no updates/deletes)
- Supports forensic analysis

**Assumptions:**

- Audit logs are never deleted (retention = indefinite)
- Disk space is not a constraint
- Audit log queries are indexed for performance

**Would Change If:** Never (compliance requirement)

**Alternative:** None (audit logging is mandatory)

---

## Module Design

### Backend Modules

**No new services needed** - Extend existing:

- `UserService` - Add action methods (lockUser, archiveUser, etc.)
- `AuditLogDataService` - Already complete
- `SessionDataService` - Already complete

**New router endpoints** in `userRouter.ts`:

```typescript
viewActivityLog(userId, filters) → AuditLog[]
viewActiveSessions(userId) → Session[]
revokeSession(sessionId) → { success: boolean }
revokeAllSessions(userId, reason?) → { count: number }
lockUser(userId, reason?) → User
unlockUser(userId) → User
archiveUser(userId, reason?) → User
restoreUser(userId) → User
```

**New schemas** in `packages/schema/src/user-actions.ts`:

```typescript
viewActivityLogInputSchema;
viewActiveSessionsInputSchema;
revokeSessionInputSchema;
revokeAllSessionsInputSchema;
lockUserInputSchema;
unlockUserInputSchema;
archiveUserInputSchema;
restoreUserInputSchema;
```

### Frontend Modules

**New components**:

- `UserActionMenu.tsx` - Grouped dropdown menu with submenus
- `UserActivityLogDrawer.tsx` - Activity log with filters/pagination
- `UserActiveSessionsDrawer.tsx` - Session list with revoke buttons
- `UserArchiveDialog.tsx` - Archive confirmation with warning
- `UserLockDialog.tsx` - Lock confirmation with reason field

**New hooks**:

- `useUserActivityLog(userId, filters)` - Fetch activity log
- `useUserActiveSessions(userId)` - Fetch active sessions
- `useRevokeSession()` - Revoke single session
- `useRevokeAllSessions()` - Revoke all sessions
- `useLockUser()` - Lock user account
- `useUnlockUser()` - Unlock user account
- `useArchiveUser()` - Archive user
- `useRestoreUser()` - Restore user

**Modified components**:

- `UserList.tsx` - Replace dropdown menu with `UserActionMenu`

---

## Testing Decisions

### Testing Philosophy

**Test external behavior, not implementation details.**

### Modules to Test

**1. UserService (Business Logic)**

- Test: lockUser() sets lockedUntil, revokes sessions, logs audit
- Test: archiveUser() sets isActive=false, revokes sessions, prevents self-archive
- Test: revokeAllSessions() invalidates all sessions, logs audit
- Why: Core business logic, security-critical

**2. Permission Middleware**

- Test: requirePermission() blocks unauthorized access
- Test: Branch-scoped permissions work correctly
- Test: Permission denials are audited
- Why: Security boundary, must be bulletproof

**3. UserActivityLogDrawer (UI)**

- Test: Filters work (date range, action type, success/failure)
- Test: Pagination loads more entries
- Test: Empty state shows when no logs
- Why: High-complexity UI, frequent use

**4. UserActionMenu (UI)**

- Test: Actions are permission-gated correctly
- Test: Submenus render and navigate properly
- Test: Disabled states work (e.g., "Unlock" when not locked)
- Why: Complex menu structure, many edge cases

### Prior Art

**Reference existing tests**:

- `packages/api/src/server/services/__tests__/AuthService.test.ts` - Service testing pattern
- `apps/web/src/components/auth/__tests__/PermissionGuard.test.tsx` - Permission testing pattern

### Test Patterns

✓ **GOOD:** Test business rules (e.g., "cannot archive last admin")
✓ **GOOD:** Test permission boundaries (e.g., "manager cannot lock admin")
✓ **GOOD:** Test audit logging (e.g., "lockUser logs USER_LOCKED action")

✗ **BAD:** Test implementation details (e.g., "calls prisma.user.update")
✗ **BAD:** Test UI styling (e.g., "button is red")
✗ **BAD:** Test framework behavior (e.g., "React renders component")

---

## Out of Scope

**Phase 1 explicitly excludes:**

- Impersonation feature (Phase 2)
- PDF export (Phase 2, CSV only in Phase 1)
- Bulk operations (Phase 4)
- Email notifications (Phase 4)
- 2FA management (Phase 4)
- Temporary role elevations (Phase 4)
- User performance reports (Phase 4)
- Merge duplicate users (Phase 4)
- Cloud sync for audit logs (Future)
- Mobile/tablet optimization (Desktop-first)

---

## Further Notes

### Risks & Mitigations

**Risk 1:** Nested menus may be confusing

- **Mitigation:** User testing in Sprint 1, fallback to action panel

**Risk 2:** Audit log queries may be slow with 100K+ entries

- **Mitigation:** Comprehensive indexing, require date range filters

**Risk 3:** Managers may abuse session revocation

- **Mitigation:** Audit all revocations, alert on suspicious patterns

**Risk 4:** Archive/restore may have edge cases (held transactions, etc.)

- **Mitigation:** Show warnings, comprehensive testing

### Dependencies

**External:**

- None (all infrastructure exists)

**Internal:**

- Permission system (already implemented)
- Audit logging (already implemented)
- Session management (already implemented)

### Rollout Plan

**Phase 1 (Week 1-2):**

- Implement 5 critical actions
- Deploy to staging
- Manager testing & feedback
- Deploy to production

**Phase 2 (Week 3-4):**

- Implement 6 high-priority actions
- Regression testing
- Deploy to production

**Phase 3 (Week 5-6):**

- Implement 5 medium-priority actions
- Final testing & documentation
- Deploy before Q2 audit

---

## Appendix: Technical Specifications

### API Contracts

**View Activity Log:**

```typescript
Input: { userId: string, filters: { startDate?, endDate?, action?, resource?, success?, limit?, offset? } }
Output: { logs: AuditLog[], total: number, hasMore: boolean }
Permission: user:view_activity
Audit: No (read-only)
```

**Revoke All Sessions:**

```typescript
Input: { userId: string, reason?: string, lockAccount?: boolean }
Output: { count: number, success: boolean }
Permission: user:revoke_all_sessions
Audit: Yes (USER_SESSIONS_REVOKED)
```

**Archive User:**

```typescript
Input: { userId: string, reason?: string }
Output: { user: User, success: boolean }
Permission: user:archive
Audit: Yes (USER_ARCHIVED)
Validation: Cannot archive self, cannot archive last admin
```

### Database Indexes

**Already exist** (no changes needed):

```sql
-- AuditLog indexes
CREATE INDEX idx_auditlog_userid_timestamp ON AuditLog(userId, timestamp);
CREATE INDEX idx_auditlog_action ON AuditLog(action);
CREATE INDEX idx_auditlog_resource_resourceid ON AuditLog(resource, resourceId);

-- Session indexes
CREATE INDEX idx_session_userid_isactive ON Session(userId, isActive);
CREATE INDEX idx_session_expiresAt ON Session(expiresAt);

-- User indexes
CREATE INDEX idx_user_isactive ON User(isActive);
CREATE INDEX idx_user_lockeduntil ON User(lockedUntil);
```

### Performance Targets

- Activity log query: <500ms (50 entries)
- Session list query: <200ms (typical 1-5 sessions)
- Revoke all sessions: <1s (typical 1-5 sessions)
- Archive user: <500ms (includes session revocation)
- UI action menu render: <100ms

---

**Document Version:** 1.0  
**Last Updated:** 2026-03-19  
**Next Review:** After Phase 1 completion
