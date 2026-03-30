# Module Deepening Candidates

**Generated**: 2026-03-19  
**Status**: Analysis Complete - Ready for Implementation

This document identifies architectural friction points in the Meditrack codebase and proposes module-deepening refactors following John Ousterhout's "Philosophy of Software Design" principles.

## Core Philosophy

**Deep modules** have small interfaces hiding large implementations:

- More testable (test at boundary, not inside)
- More AI-navigable (less file-hopping)
- More maintainable (implementation can change freely)
- Less risky (fewer integration seams)

---

## Candidate 1: Application Initialization & Lifecycle Management

**Priority**: Medium  
**Confidence**: 85%  
**Estimated Effort**: 2-3 days

### Cluster

- `apps/electron/src/main.ts`
- `apps/electron/src/core/Application.ts`
- `packages/api/src/server/initialization.ts`
- `apps/electron/src/services/DatabasePathService.ts`
- `apps/electron/src/config/index.ts`

### Why They're Coupled

- Shared initialization sequence (app.whenReady → config load → path resolution → DB init → router creation)
- Co-ownership of startup/shutdown lifecycle
- Hidden dependencies on execution order (config must load before DB, DB before router, etc.)
- Type coupling through `DatabaseServices` interface that wires 20+ services
- Error handling scattered across initialization steps

### Current Friction

Understanding application startup requires navigating 5 files in specific order:

1. `main.ts` - Entry point with sequential async calls
2. `Configuration` - Aggregates 6 config classes
3. `DatabasePathService` - Resolves paths with fallback strategies
4. `initialization.ts` - Creates 20+ services in specific order
5. `Application.ts` - Orchestrates lifecycle events

### Dependency Category

- **In-process**: Configuration, path resolution, service wiring
- **Local-substitutable**: Database via PGLite, file system via in-memory FS

### Test Impact

**Replace**:

- Individual unit tests for Configuration, DatabasePathService, Application that mock each other
- Tests that mock Electron APIs (app.getPath, safeStorage) scattered across files

**New boundary tests**:

- Full initialization flow tests with in-memory DB and FS
- Startup failure scenarios (DB unavailable, config invalid, etc.)
- Shutdown cleanup verification

**Eliminate**:

- Complex mocking of Electron APIs across multiple test files
- Tests that verify initialization order (becomes implementation detail)

### Chain-of-Verification

- ✓ Reduces interface from 5 files with 15+ methods to single `bootstrap()` entry point
- ✓ Improves testability - test entire startup sequence with local substitutes
- ✓ Dependencies properly classified (in-process + local-substitutable)
- ✓ Survives refactoring - can change internal wiring without breaking callers
- ✓ More AI-navigable - understand entire bootstrap in one module vs. 5 files

### Proposed Interface (Conceptual)

```typescript
// Small interface - single entry point
class ApplicationBootstrap {
  async bootstrap(electronApp: ElectronApp): Promise<Application> {
    // Hides: config loading, path resolution, DB init, service wiring, error handling
  }
}

// Usage
const app = await bootstrap.bootstrap(electronApp);
```

---

## Candidate 2: Authentication & Session Management ⭐ RECOMMENDED

**Priority**: High  
**Confidence**: 90%  
**Estimated Effort**: 3-4 days

### Cluster

- `packages/api/src/server/services/AuthService.ts`
- `packages/db/src/services/UserDataService.ts`
- `packages/db/src/services/SessionDataService.ts`
- `packages/db/src/services/AuditLogDataService.ts`
- `packages/db/src/services/PermissionDataService.ts`
- `packages/db/src/services/BranchDataService.ts`

### Why They're Coupled

- AuthService depends on 5 data services (tight coupling)
- Shared types: `LoginResult`, `SessionWithUser`, `UserWithRelations`
- Co-ownership of authentication concept (login requires user lookup + session creation + audit logging + permission fetching + branch validation)
- Call patterns: Every auth operation touches 3-5 data services in specific order
- Hidden dependencies: Password hashing, JWT generation, lockout logic scattered across methods

### Current Friction

Understanding login flow requires navigating 6 files:

1. `AuthService.login()` - Entry point (150+ lines)
2. `UserDataService.getUserByUsername()` - User lookup
3. `SessionDataService.createSession()` - Session creation
4. `AuditLogDataService.createAuditLog()` - Audit logging
5. `PermissionDataService.getPermissionNamesForRole()` - Permission fetching
6. `BranchDataService.getBranchByCode()` - Branch validation

Each auth operation has similar fan-out pattern, making changes risky.

### Dependency Category

- **In-process**: Password hashing, JWT generation, lockout logic, validation
- **Local-substitutable**: Database operations via PGLite

### Test Impact

**Replace**:

- AuthService tests that mock 5 data services + bcrypt + jwt
- Individual data service tests for auth-related methods
- Tests that verify call order between services

**New boundary tests**:

- Full authentication flows (login, logout, session validation, password change) with PGLite
- Security scenarios (account lockout, invalid credentials, expired sessions)
- Audit trail verification

**Eliminate**:

- Complex mock setup for UserDataService, SessionDataService, AuditLogDataService, PermissionDataService, BranchDataService
- Tests that mock bcrypt and jwt libraries

### Chain-of-Verification

- ✓ Reduces interface from 6 services with 30+ methods to single AuthModule with 5-7 methods
- ✓ Improves testability - test auth flows at boundary with real DB logic
- ✓ Dependencies properly classified (in-process + local-substitutable)
- ✓ Survives refactoring - can change internal data access patterns without breaking callers
- ✓ More AI-navigable - understand auth in one module vs. bouncing between 6 files

### Proposed Interface (Conceptual)

```typescript
// Small interface - core auth operations
class AuthModule {
  async login(credentials: LoginInput): Promise<AuthResult> {
    // Hides: user lookup, password verification, lockout checking, session creation,
    // audit logging, permission fetching, branch validation
  }

  async logout(token: string): Promise<void> {
    // Hides: session invalidation, audit logging
  }

  async validateSession(token: string): Promise<SessionInfo> {
    // Hides: JWT verification, session lookup, expiry checking, activity update
  }

  async changePassword(
    userId: string,
    passwords: PasswordChange,
  ): Promise<void> {
    // Hides: verification, hashing, session invalidation, audit logging
  }

  async quickSwitch(pin: string, context: SwitchContext): Promise<AuthResult> {
    // Hides: PIN verification, session switching, audit logging
  }
}

// Usage is simple
const result = await auth.login({ username, password, branchId });
```

---

## Candidate 3: Configuration System

**Priority**: Medium  
**Confidence**: 75%  
**Estimated Effort**: 2-3 days

### Cluster

- `apps/electron/src/config/Configuration.ts`
- `apps/electron/src/config/AppConfig.ts`
- `apps/electron/src/config/DatabaseConfig.ts`
- `apps/electron/src/config/SecurityConfig.ts`
- `apps/electron/src/config/EnvironmentConfig.ts`
- `apps/electron/src/config/UserDataConfig.ts`
- `apps/electron/src/services/DatabasePathService.ts`

### Why They're Coupled

- Configuration aggregates 6 config classes as singletons
- DatabaseConfig depends on DatabasePathService
- UserDataConfig depends on Electron's safeStorage
- DatabasePathService depends on Electron's app.getPath()
- Shared validation logic scattered across classes
- Co-ownership of "application settings" concept
- Singleton pattern makes testing difficult

### Current Friction

Understanding configuration requires navigating 7 files:

1. `Configuration.ts` - Aggregator with getInstance()
2. `AppConfig.ts` - App-level settings
3. `DatabaseConfig.ts` - DB connection settings
4. `SecurityConfig.ts` - CSP and security policies
5. `EnvironmentConfig.ts` - Environment detection
6. `UserDataConfig.ts` - User-specific encrypted settings
7. `DatabasePathService.ts` - Path resolution with fallbacks

Each config class is a singleton, making it hard to test with different configurations.

### Dependency Category

- **In-process**: Validation, aggregation, defaults
- **True external**: Electron APIs (app.getPath, safeStorage)

### Test Impact

**Replace**:

- Individual config class tests that mock Electron APIs
- Tests that mock getInstance() for different scenarios

**New boundary tests**:

- Configuration loading/validation with mocked Electron boundary
- Fallback strategies (dev vs prod, custom paths, missing config)
- Validation error scenarios

**Eliminate**:

- Singleton getInstance() mocking complexity
- Tests that verify config aggregation (becomes implementation detail)

### Chain-of-Verification

- ✓ Reduces interface from 7 classes with 20+ methods to single ConfigModule with load/validate/get
- ✓ Improves testability - mock Electron at boundary, test real config logic
- ✓ Dependencies properly classified (in-process + true external)
- ✓ Survives refactoring - can change internal config structure without breaking callers
- ⚠️ More AI-navigable - reduces files but config is inherently complex

### Proposed Interface (Conceptual)

```typescript
// Small interface - config lifecycle
class ConfigModule {
  async load(electronApp: ElectronApp): Promise<Config> {
    // Hides: path resolution, file loading, decryption, validation, defaults
  }

  validate(config: Config): ValidationResult {
    // Hides: validation rules for all config sections
  }

  get<T>(path: string): T {
    // Hides: nested config access, type safety
  }
}

// Usage
const config = await configModule.load(app);
const dbUrl = config.get("database.url");
```

---

## Candidate 4: Router Creation & Service Wiring

**Priority**: Low  
**Confidence**: 70%  
**Estimated Effort**: 4-5 days

### Cluster

- `packages/api/src/server/router.ts` (createRouter)
- `packages/api/src/server/initialization.ts`
- 12 domain routers (auth, products, users, categories, etc.)
- `packages/api/src/server/procedures.ts` (createAuthedProcedure)

### Why They're Coupled

- createRouter depends on DatabaseServices (20+ services)
- Each domain router depends on 3-5 services (data service + authed + permission + audit)
- Shared authentication middleware pattern
- Co-ownership of "API surface" concept
- Hidden dependencies: Router signature changes when adding new services

### Current Friction

Understanding API surface requires navigating 12+ files:

1. `router.ts` - Main router composition
2. `initialization.ts` - Service creation (20+ services)
3. `authRouter.ts` - Auth endpoints
4. `productRouter.ts` - Product endpoints
5. ... 10 more domain routers

Adding a new endpoint requires modifying router signature and initialization.

### Dependency Category

- **In-process**: Router composition, middleware chaining
- **Local-substitutable**: Database services via PGLite

### Test Impact

**Replace**:

- Individual router tests that mock services
- Tests that verify router composition

**New boundary tests**:

- Full API endpoint tests with PGLite
- Authentication/authorization flows
- Error handling scenarios

**Eliminate**:

- Complex service mocking for each router
- Tests that verify middleware chaining (becomes implementation detail)

### Chain-of-Verification

- ✓ Reduces interface from 12 router files to single API module
- ✓ Improves testability - test endpoints with real DB logic
- ✓ Dependencies properly classified (in-process + local-substitutable)
- ⚠️ Survives refactoring - but domain routers may need to remain separate for organization
- ⚠️ More AI-navigable - reduces files but may lose domain separation clarity

### Proposed Interface (Conceptual)

```typescript
// Small interface - API creation
class APIModule {
  createRouter(services: DatabaseServices): Router {
    // Hides: domain router composition, middleware setup, auth procedure creation
  }
}

// Usage
const router = apiModule.createRouter(dbServices);
```

**Note**: This candidate has lower confidence because domain separation may be valuable. Consider carefully before implementing.

---

## Candidate 5: Database Service & Backup Management

**Priority**: Medium  
**Confidence**: 80%  
**Estimated Effort**: 2-3 days

### Cluster

- `apps/electron/src/services/DatabaseService.ts`
- `apps/electron/src/services/DatabasePathService.ts`
- `apps/electron/src/config/DatabaseConfig.ts`
- Prisma client management

### Why They're Coupled

- DatabaseService depends on DatabaseConfig and DatabasePathService
- Shared responsibility for connection lifecycle + backups + path resolution
- Co-ownership of "database infrastructure" concept
- Hidden dependencies: Backup logic depends on path resolution, connection depends on config

### Current Friction

Understanding database infrastructure requires navigating 3 files:

1. `DatabaseService.ts` - Connection lifecycle + backups (300+ lines)
2. `DatabasePathService.ts` - Path resolution with fallback strategies
3. `DatabaseConfig.ts` - Connection settings

Each file has complex logic that's hard to test in isolation.

### Dependency Category

- **Local-substitutable**: Prisma client, file system operations

### Test Impact

**Replace**:

- DatabaseService tests that mock Prisma + fs + path + config
- DatabasePathService tests that mock Electron APIs
- DatabaseConfig tests that mock path service

**New boundary tests**:

- Full database lifecycle tests with PGLite + in-memory FS
- Backup/restore scenarios
- Path resolution fallback strategies

**Eliminate**:

- Complex mocking of Prisma client, fs operations, path resolution
- Tests that verify interaction between service/path/config

### Chain-of-Verification

- ✓ Reduces interface from 3 classes with 15+ methods to single DatabaseModule with init/backup/disconnect
- ✓ Improves testability - test with PGLite and in-memory FS
- ✓ Dependencies properly classified (local-substitutable)
- ✓ Survives refactoring - can change internal backup/path logic without breaking callers
- ✓ More AI-navigable - understand DB infrastructure in one module vs. 3 files

### Proposed Interface (Conceptual)

```typescript
// Small interface - DB lifecycle
class DatabaseModule {
  async initialize(config: DbConfig): Promise<Connection> {
    // Hides: path resolution, connection setup, migration running
  }

  async backup(): Promise<BackupResult> {
    // Hides: path resolution, file copying, cleanup
  }

  async disconnect(): Promise<void> {
    // Hides: connection cleanup, resource disposal
  }

  getStatistics(): DbStats {
    // Hides: query execution, stat aggregation
  }
}

// Usage
const db = await dbModule.initialize(config);
await db.backup();
```

---

## Summary & Recommendations

### Priority Order for Implementation

1. **Candidate 2: Authentication & Session Management** ⭐
   - Highest confidence (90%)
   - Clearest boundaries
   - Immediate pain relief (reduces 5-service dependency fan-out)
   - Estimated: 3-4 days

2. **Candidate 5: Database Service & Backup Management**
   - High confidence (80%)
   - Clear boundaries
   - Improves testability significantly
   - Estimated: 2-3 days

3. **Candidate 1: Application Initialization & Lifecycle**
   - Good confidence (85%)
   - Reduces startup complexity
   - Estimated: 2-3 days

4. **Candidate 3: Configuration System**
   - Medium confidence (75%)
   - Reduces singleton complexity
   - Estimated: 2-3 days

5. **Candidate 4: Router Creation & Service Wiring**
   - Lower confidence (70%)
   - May lose valuable domain separation
   - Estimated: 4-5 days
   - **Recommendation**: Defer until other candidates are complete

### Implementation Strategy

**Phase 1: Quick Wins (Week 1-2)**

- Implement Candidate 2 (Auth) - highest impact
- Implement Candidate 5 (Database) - clear boundaries

**Phase 2: Foundation (Week 3-4)**

- Implement Candidate 1 (Initialization) - builds on Phase 1
- Implement Candidate 3 (Configuration) - supports Phase 1

**Phase 3: Evaluation (Week 5)**

- Evaluate Candidate 4 (Router) - may not be needed after Phase 1-2
- Document lessons learned
- Identify new deepening opportunities

### Success Metrics

For each candidate, measure:

- **File navigation reduction**: How many files to understand a concept (before vs after)
- **Test complexity reduction**: Lines of mock setup code (before vs after)
- **Interface simplification**: Number of public methods (before vs after)
- **Coupling reduction**: Number of dependencies (before vs after)

### Next Steps

1. Review this document with the team
2. Select first candidate to implement (recommend Candidate 2)
3. Create detailed RFC for selected candidate
4. Implement with test-first approach
5. Measure success metrics
6. Iterate to next candidate

---

## Appendix: Dependency Categories Reference

### 1. In-process

- **What**: Pure computation, in-memory state, no I/O
- **Strategy**: Always deepenable — just merge the modules and test directly
- **Testing**: Direct unit tests at the boundary

### 2. Local-substitutable

- **What**: Dependencies that have local test stand-ins
- **Strategy**: Test with local stand-in running in test suite
- **Examples**: Database (PGLite), File system (in-memory FS), Redis (in-memory)
- **Testing**: Integration tests with local stand-in

### 3. Remote but owned (Ports & Adapters)

- **What**: Your own services across a network boundary
- **Strategy**: Define port at boundary, inject adapters
- **Testing**: Integration tests with in-memory adapter

### 4. True external (Mock)

- **What**: Third-party services you don't control
- **Strategy**: Mock at the boundary
- **Testing**: Unit tests with mocked boundary

---

**Document Status**: Ready for team review and implementation planning
