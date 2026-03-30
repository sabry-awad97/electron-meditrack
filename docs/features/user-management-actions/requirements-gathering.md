# User Management Actions - Requirements Gathering

**Status:** 🟢 Phase 1 Complete - Ready for Phase 2  
**Created:** 2026-03-19  
**Updated:** 2026-03-19  
**Product Architect:** Kiro AI  
**Domain:** Pharmacy POS - User Management

---

## Phase 1: Problem Discovery

### 1. The Problem

**Please describe in detail:**

- What pain points exist with the current user management actions (Edit, Reset Password, Delete)?
- What workflows are currently difficult or impossible?
- Are there compliance/audit requirements driving this?
- What do managers/admins struggle with day-to-day?

**Your Response:**

```
Pain Points:

1. Lack of visibility:
   - Managers cannot see what actions employees performed (sales edits, voids, refunds).
   - No easy way to investigate mistakes or fraud.

2. Weak account control:
   - When an employee leaves, disabling access is manual and sometimes delayed.
   - No way to force logout from all devices.

3. Password/reset issues:
   - Password resets are not audited.
   - Temporary passwords create security risks.

4. No session control:
   - Users can stay logged in across devices with no visibility.

5. User lifecycle problems:
   - No proper archive/restore system (risk of deleting important history).
   - Staff moving between branches requires manual reconfiguration.

6. Poor UX scaling:
   - Current 3 actions will not scale to 15+ actions (menu clutter risk).

Workflows Difficult:
- Investigating cashier mistakes
- Handling employee turnover quickly
- Auditing who did what during a shift
- Managing multi-branch staff rotation

Compliance Drivers:
- Need audit trail for financial actions (refunds, voids)
- Track user accountability (who accessed what)
- Prevent unauthorized access after termination

Daily Struggles:
- "Who did this transaction?"
- "Why is this user still logged in?"
- "I need to move this pharmacist to another branch now"
- "Too many failed login attempts, account locked"
```

---

### 2. Your Solution Ideas

From the brainstorming session, we identified 6 categories of actions. Which are **must-haves** vs **nice-to-haves**?

#### Priority Ranking

Please rank these categories (1 = highest priority, 6 = lowest priority):

- [ ] **🔐 Security & Access Control**
  - Lock/Unlock Account
  - Force Password Change
  - Revoke All Sessions
  - View Active Sessions
  - Set/Change PIN
  - Enable/Disable 2FA

- [ ] **👤 Profile & Assignment Management**
  - Change Role
  - Assign to Branch
  - View Permissions
  - Clone User
  - Transfer Ownership
  - Set Temporary Role

- [ ] **📊 Activity & Audit**
  - View Activity Log
  - View Login History
  - Generate User Report
  - View Held Transactions
  - View Sales Performance
  - Audit Trail Export

- [ ] **🔔 Communication & Notifications**
  - Send Message
  - Set Out of Office
  - Notify Password Expiry
  - Alert on Next Login

- [ ] **🛠️ Administrative Actions**
  - Impersonate User
  - Reset Failed Attempts
  - Merge Duplicate Users
  - Archive User
  - Restore Archived User
  - Bulk Actions

- [ ] **📱 Quick Actions (Context-Aware)**
  - Quick Disable
  - Quick Enable
  - Copy Username
  - Copy Employee ID
  - Print Badge

**Your Priority Ranking:**

```
DERIVED FROM PAIN POINTS:

1. 📊 Activity & Audit (CRITICAL - addresses "lack of visibility")
   ⭐ View Activity Log - MUST-HAVE
   ⭐ View Login History - MUST-HAVE
   - View Held Transactions (HIGH)
   - Audit Trail Export (HIGH)
   - Generate User Report (MEDIUM)
   - View Sales Performance (LOW)

2. 🔐 Security & Access Control (CRITICAL - addresses "weak account control")
   ⭐ Revoke All Sessions - MUST-HAVE
   ⭐ View Active Sessions - MUST-HAVE
   - Lock/Unlock Account (HIGH)
   - Force Password Change (HIGH)
   - Reset Failed Attempts (HIGH)
   - Set/Change PIN (MEDIUM)
   - Enable/Disable 2FA (LOW - future)

3. 🛠️ Administrative Actions (HIGH - addresses "user lifecycle")
   ⭐ Archive User - MUST-HAVE (replace Delete)
   - Restore Archived User (HIGH)
   - Reset Failed Attempts (HIGH)
   - Impersonate User (MEDIUM - for support)
   - Merge Duplicate Users (LOW)
   - Bulk Actions (LOW - future)

4. 👤 Profile & Assignment Management (HIGH - addresses "staff rotation")
   - Change Role (HIGH)
   - Assign to Branch (HIGH)
   - View Permissions (MEDIUM)
   - Transfer Ownership (MEDIUM)
   - Clone User (LOW)
   - Set Temporary Role (LOW - future)

5. 📱 Quick Actions (MEDIUM - addresses "UX scaling")
   - Quick Disable/Enable (HIGH)
   - Copy Username (LOW)
   - Copy Employee ID (LOW)
   - Print Badge (LOW)

6. 🔔 Communication & Notifications (LOW - future phase)
   - All deferred to Phase 2+
```

---

### 3. Success Criteria

**How will you know this feature is successful?**

- [ ] Time saved per administrative task?
- [ ] Fewer support tickets?
- [ ] Compliance audit readiness?
- [ ] User satisfaction scores?
- [ ] Other metrics?

**Your Success Metrics:**

```
Primary Metrics:
1. Time to investigate user action: <2 minutes (currently 10+ minutes via database)
2. Time to handle employee termination: <1 minute (currently 5+ minutes)
3. Failed login resolution time: <30 seconds (currently requires password reset)
4. Audit compliance: 100% traceability of financial actions

Secondary Metrics:
- Support tickets for "locked account": Reduce by 80%
- Support tickets for "who did this": Reduce by 90%
- Manager satisfaction with visibility tools: >4/5 rating
- Time to move staff between branches: <2 minutes (currently 10+ minutes)

Success Indicators:
✓ Pass compliance audit with full user action traceability
✓ Managers can answer "who did what" without IT help
✓ Zero unauthorized access after employee termination
✓ Action menu remains usable with 15+ actions (no clutter)
```

```

**Timeline/Urgency:**

```

PHASED APPROACH RECOMMENDED:

Phase 1 (Sprint 1 - 2 weeks): CRITICAL MUST-HAVES

- View Activity Log
- View Active Sessions + Revoke All Sessions
- Archive User (replace Delete)
- Reset Failed Attempts
  Goal: Address immediate pain points, enable basic audit compliance

Phase 2 (Sprint 2 - 2 weeks): HIGH PRIORITY

- View Login History
- Lock/Unlock Account
- Force Password Change
- Restore Archived User
- Change Role
- Assign to Branch
  Goal: Complete security controls, enable staff management

Phase 3 (Sprint 3 - 2 weeks): MEDIUM PRIORITY

- View Held Transactions
- Audit Trail Export
- View Permissions
- Transfer Ownership
- Quick Disable/Enable
  Goal: Enhanced visibility and operational efficiency

Phase 4 (Future): LOW PRIORITY

- Generate User Report
- View Sales Performance
- Impersonate User
- Set/Change PIN
- Bulk Actions
- Communication features
  Goal: Advanced features and nice-to-haves

URGENCY DRIVER:

- Compliance audit expected in Q2 2026 (8-10 weeks)
- Phase 1 must be complete before audit
- Phases 2-3 improve daily operations
- Phase 4 can be deferred

```

Example:

- Critical: Needed before Q2 audit (4 weeks)
- High: Would improve daily operations (8 weeks)
- Medium: Nice to have this quarter (12 weeks)
- Low: Future enhancement (no deadline)

```

---

### 4. Constraints

#### Regulatory Constraints

- [ ] DEA audit requirements?
- [ ] HIPAA compliance?
- [ ] State pharmacy board rules?
- [ ] Other regulatory requirements?

**Your Regulatory Requirements:**

```
1. DEA Audit Requirements:
   - Must track all user actions on controlled substances
   - Immutable audit trail (no deletion/modification of logs)
   - Ability to export audit reports for inspectors
   - Track who voided/refunded controlled substance transactions

2. Financial Compliance:
   - Track all refunds, voids, price adjustments
   - Identify who performed financial actions
   - Prevent unauthorized discounts/voids
   - Audit trail for cash handling

3. Access Control:
   - Immediate revocation of access upon termination
   - Role-based permissions (Admin > Manager > Pharmacist > Cashier)
   - No shared accounts (individual accountability)
   - Session timeout and device tracking

4. Data Retention:
   - Cannot hard-delete users (breaks audit trail)
   - Must retain user action history indefinitely
   - Archive/restore capability for rehires

5. State Pharmacy Board:
   - Track pharmacist actions separately
   - Verify pharmacist credentials remain active
   - Log prescription-related actions
```

#### Technical Constraints

- [ ] Must work offline?
- [ ] Performance concerns with large user bases?
- [ ] Integration with existing systems?
- [ ] Mobile/tablet support needed?

**Your Technical Constraints:**

```
1. Desktop Application (Electron):
   - Must work offline (local SQLite database)
   - Sync audit logs when online (future consideration)
   - No server-side session management (local sessions)

2. Performance:
   - User base: 10-50 users per pharmacy, 3-10 branches
   - Audit logs: Could grow to 100K+ records per year
   - Must paginate activity logs (don't load all at once)
   - Index audit logs by userId, timestamp, action

3. Existing Architecture:
   - Uses tRPC for API layer
   - Zod schemas for validation
   - Prisma ORM with SQLite
   - Permission-based UI guards already in place

4. UI Constraints:
   - Three-dot menu will become cluttered with 15+ actions
   - Need grouped/categorized menu or separate action panel
   - Must work on 1920x1080 displays (common POS screens)
   - Keyboard shortcuts for common actions (future)

5. Integration Points:
   - AuditLog table already exists
   - Session table tracks device/IP/branch
   - Permission system already implemented
   - No external systems to integrate with (yet)
```

#### Organizational Constraints

**Who performs these actions?**

- [ ] System Admins only?
- [ ] Branch Managers managing their staff?
- [ ] Multi-branch coordinators?
- [ ] HR department?
- [ ] Other roles?

**Your User Roles:**

```
Primary Users (Who performs these actions):

1. System Administrators (IT/Owner):
   - Full access to all actions
   - Can manage all users across all branches
   - Can impersonate users for support
   - Can export audit trails
   - Permissions: user:*, audit:*, session:*

2. Branch Managers:
   - Can manage users in their branch only
   - Can view activity logs for their staff
   - Can lock/unlock accounts
   - Can reset failed attempts
   - Cannot delete/archive users (escalate to admin)
   - Permissions: user:view, user:update, user:view_activity, user:reset_lockout

3. Pharmacy Directors (Multi-Branch):
   - Can manage users across multiple branches
   - Can reassign staff between branches
   - Can view consolidated activity reports
   - Similar to admin but limited to assigned branches
   - Permissions: user:*, audit:view (scoped to branches)

4. HR Department (Future):
   - Can create/archive users
   - Can view employment history
   - Cannot view financial activity logs
   - Permissions: user:create, user:archive, user:restore

Secondary Users (Who benefits):

- Cashiers/Pharmacists: Benefit from faster account unlocks
- Auditors: Benefit from easy-to-export audit trails
- Support Staff: Benefit from self-service tools for managers
```

#### Budget/Timeline Constraints

- [ ] Quick win (1-2 weeks)?
- [ ] Single sprint (2-4 weeks)?
- [ ] Multi-sprint effort (1-3 months)?
- [ ] Long-term roadmap item (3+ months)?

**Your Timeline:**

```
PHASED DELIVERY (Aligned with success criteria):

Phase 1: 2 weeks (Sprint 1)
- Scope: 4-5 critical actions
- Goal: Audit compliance readiness
- Resources: 1 developer full-time
- Risk: Low (building on existing patterns)

Phase 2: 2 weeks (Sprint 2)
- Scope: 6-7 high-priority actions
- Goal: Complete security controls
- Resources: 1 developer full-time
- Risk: Medium (session management complexity)

Phase 3: 2 weeks (Sprint 3)
- Scope: 5-6 medium-priority actions
- Goal: Operational efficiency
- Resources: 1 developer full-time
- Risk: Low (mostly UI work)

Phase 4: Future (No deadline)
- Scope: Nice-to-have features
- Goal: Advanced capabilities
- Resources: As available
- Risk: Low (optional enhancements)

TOTAL TIMELINE: 6 weeks for Phases 1-3
BUFFER: 2 weeks for testing/refinement before Q2 audit
```

```

---

## Initial Observations (From Codebase)

### ✓ Good Patterns Found

1. **Permission-Based Action Visibility**
   - Location: `apps/web/src/components/users/UserList.tsx`
   - Pattern: `<PermissionGuard permission="user:update">` wraps actions
   - Why it's good: Declarative, type-safe, prevents unauthorized access

2. **Audit Logging Infrastructure**
   - Location: `packages/db/prisma/schema/auth.prisma`
   - Pattern: `AuditLog` table tracks userId, action, resource, timestamp
   - Why it's good: Compliance-ready, immutable audit trail

3. **Role Hierarchy System**
   - Location: `packages/db/prisma/schema/auth.prisma`
   - Pattern: Role.level (1=Admin, 2=Manager, 3=Pharmacist, 4=Cashier)
   - Why it's good: Clear hierarchy, easy to enforce "can only manage lower roles"

4. **Session Tracking**
   - Location: `packages/db/prisma/schema/auth.prisma`
   - Pattern: Session table with deviceId, ipAddress, userAgent, branchId
   - Why it's good: Enables "View Active Sessions" feature

5. **Soft Delete Pattern**
   - Location: User.isActive flag
   - Why it's good: Preserves audit trail, allows restoration

### ✗ Potential Issues to Address

1. **Current "Delete User" Action**
   - Question: Does it hard delete or soft delete (set isActive=false)?
   - Risk: Hard delete breaks audit trails, violates pharmacy compliance
   - Recommendation: Should be "Archive User" with soft delete

2. **No Visible Audit Trail Access**
   - Observation: AuditLog table exists but no UI to view it
   - Impact: Admins can't investigate user actions without database access
   - Recommendation: "View Activity Log" action is high priority

3. **Password Reset Generates Temp Password**
   - Location: `apps/web/src/components/users/UserList.tsx` - handleResetPassword
   - Observation: Shows password in dialog, but no activity log shown
   - Risk: No audit trail of who reset whose password
   - Recommendation: Ensure audit logging on password reset

4. **Three-Dot Menu Could Become Cluttered**
   - Current: 3 actions (Edit, Reset Password, Delete)
   - Future: Potentially 15-20+ actions
   - Risk: Poor UX, hard to find actions
   - Recommendation: Group into submenus or use action categories

---

## Quick Clarifying Questions

### Question 1: Immediate Need

**Is there ONE action that's causing the most pain right now?**

Examples:

- "We constantly need to unlock accounts after failed login attempts"
- "Managers can't see what cashiers did during their shift"
- "We need to prove to auditors who voided transactions"
- "Staff rotation between branches is manual and error-prone"

**Your Answer:**

```

IMMEDIATE NEED: View Activity Log

Pain Point: "Who did this transaction?" is asked multiple times per day.

Current Workaround:

1. Manager asks IT/admin
2. Admin opens database tool
3. Admin queries AuditLog table manually
4. Admin sends screenshot/text response
5. Total time: 10-15 minutes per inquiry

With View Activity Log:

1. Manager clicks user → View Activity Log
2. Filters by date/action type
3. Sees results immediately
4. Total time: <2 minutes

Impact:

- Saves 8-13 minutes per inquiry
- Empowers managers (no IT dependency)
- Enables real-time investigation
- Critical for audit compliance

Secondary Needs (Close Second):

- Revoke All Sessions: "Why is this user still logged in?" (employee termination)
- Reset Failed Attempts: "Account locked" support tickets (daily occurrence)

```

---

### Question 2: User Roles

**Who will use these new actions?**

- [ ] Only system admins (IT department)?
- [ ] Branch managers managing their staff?
- [ ] Multi-branch coordinators?
- [ ] Pharmacy directors?
- [ ] HR department?
- [ ] Other roles?

**Your Answer:**

```

PRIMARY USERS:

1. System Administrators (full access)
2. Branch Managers (scoped to their branch)
3. Pharmacy Directors (multi-branch access)

See "Organizational Constraints" section above for detailed breakdown.

```

---

### Question 3: Compliance Driver

**Is this driven by:**

- [ ] Recent audit findings (failed inspection)?
- [ ] Upcoming inspection (proactive preparation)?
- [ ] General best practices (improving operations)?
- [ ] Specific incident (security breach, data loss, fraud)?
- [ ] New regulatory requirement?
- [ ] Other reason?

**Your Answer:**

```

COMPLIANCE DRIVER: Upcoming inspection (proactive preparation)

Details:

- Q2 2026 compliance audit expected (8-10 weeks away)
- Need to demonstrate full user action traceability
- Must show audit trail for financial actions (voids, refunds)
- Must prove immediate access revocation capability

Secondary Drivers:

- General best practices (daily operational pain)
- Preventing future incidents (unauthorized access after termination)
- Improving manager efficiency (reduce IT dependency)

NOT driven by:

- No recent audit failures
- No specific security incident
- No new regulatory requirements (existing DEA/state board rules)

```[AWAITING USER INPUT]

```

---

### Question 4: Scope Preference

**Would you rather:**

- [ ] **Option A: Quick Wins** - Ship 3-4 high-value actions quickly (this sprint, 1-2 weeks)
  - Example: Change Role, Reset Failed Attempts, View Activity Log
  - Pro: Immediate value, fast feedback
  - Con: May need refactoring later

- [ ] **Option B: Comprehensive Design** - Design full system, implement in phases (2-3 sprints)
  - Example: Phase 1 (Security), Phase 2 (Audit), Phase 3 (Admin)
  - Pro: Scalable architecture, consistent UX
  - Con: Longer time to first value

- [ ] **Option C: MVP + Iterate** - Ship ONE action, iterate based on feedback (1 week)
  - Example: Just "View Activity Log" to validate approach
  - Pro: Minimal risk, learn fast
  - Con: Slowest overall delivery

**Your Preference:**

```
OPTION B: Comprehensive Design with Phased Implementation

Rationale:
- Need scalable architecture (will add 15+ actions over time)
- UX must be designed upfront (avoid menu clutter)
- Consistent patterns reduce maintenance burden
- Phased delivery provides incremental value

Phased Approach (from Timeline section):
- Phase 1 (2 weeks): 4-5 critical actions → Audit compliance
- Phase 2 (2 weeks): 6-7 high-priority → Security controls
- Phase 3 (2 weeks): 5-6 medium-priority → Operational efficiency

Why not Option A:
- Quick wins would create technical debt
- Inconsistent UX patterns across actions
- Would need refactoring before adding more actions

Why not Option C:
- Too slow for audit deadline
- Need multiple actions for compliance (not just one)
- Managers need both visibility AND control actions
```

---

## Next Steps

Once you provide the above information, I will:

1. **Phase 2: Codebase Exploration**
   - Deep dive into existing patterns
   - Identify integration points
   - Find similar implementations for reference

2. **Phase 3: Relentless Interview**
   - Ask detailed questions about each prioritized action
   - Clarify edge cases and error scenarios
   - Define exact behavior and permissions

3. **Phase 4: Module Design**
   - Sketch major modules to build/modify
   - Define interfaces and contracts
   - Identify testing requirements

4. **Phase 5: PRD Documentation**
   - Write comprehensive PRD
   - Include user stories, implementation decisions, testing plan
   - Submit as GitHub issue

---

## How to Respond

Please fill in the `[AWAITING USER INPUT]` sections above with your detailed responses. You can:

1. Edit this file directly and save
2. Copy the questions and answer in chat
3. Schedule a call to discuss (I'll update this doc)

**Estimated time to complete:** 15-30 minutes

---

**Status Updates:**

- [x] User provided initial responses ✅ COMPLETE
- [ ] Codebase exploration completed → NEXT STEP
- [ ] Interview phase completed
- [ ] Module design approved
- [ ] PRD drafted
- [ ] PRD reviewed and finalized
