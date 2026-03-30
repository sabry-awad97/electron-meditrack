import {
  windowActionSchema,
  windowControlResponseSchema,
} from "@meditrack/schema";
import { SystemService } from "./services/SystemService";
import { WindowService } from "./services/WindowService";
import { createSystemRouter } from "./routers/systemRouter";
import { createCategoryRouter } from "./routers/categoryRouter";
import { createUnitRouter } from "./routers/unitRouter";
import { createCompanyRouter } from "./routers/company";
import { createBranchRouter } from "./routers/branchRouter";
import { createLocationRouter } from "./routers/location";
import { createBatchRouter } from "./routers/batchRouter";
import { createHeldTransactionRouter } from "./routers/heldTransactionRouter";
import { createAuthRouter } from "./routers/authRouter";
import { createUserRouter } from "./routers/userRouter";
import { createAuditRouter } from "./routers/auditRouter";
import { createRoleRouter } from "./routers/roleRouter";
import type { DatabaseServices } from "./initialization";
import { os } from "@orpc/server";
import { createProductRouter } from "./routers/productRouter";
import { createCustomerRouter } from "./routers/customerRouter";
import { createAuthedProcedure } from "./procedures";

/**
 * Initialize system services
 */
const systemService = new SystemService();
const windowService = new WindowService();

/**
 * Create the API router with injected database services
 */
export function createRouter(dbServices: DatabaseServices) {
  // Create authenticated base procedure
  const authed = createAuthedProcedure(dbServices.authService);

  return os.router({
    // System routes (public) - delegated to system router
    system: createSystemRouter(systemService),

    // Window control (public)
    controlWindow: os
      .input(windowActionSchema)
      .output(windowControlResponseSchema)
      .handler(({ input }) => windowService.controlWindow(input)),

    // Authentication routes (public)
    auth: createAuthRouter(dbServices.authService),

    // Role routes (public - needed for role selection in UI)
    roles: createRoleRouter(dbServices.roleService),

    // User management routes (protected)
    users: createUserRouter(
      dbServices.userBusinessService,
      authed,
      dbServices.permissionBusinessService,
      dbServices.auditService,
      dbServices.sessionService,
      dbServices.saleBusinessService,
      dbServices.heldTransactionService,
    ),

    // Audit log routes (protected)
    audit: createAuditRouter(
      dbServices.auditService,
      authed,
      dbServices.permissionBusinessService,
    ),

    // Protected domain routers (require authentication)
    products: createProductRouter(
      dbServices.productService,
      dbServices.batchService,
      authed,
      dbServices.permissionBusinessService,
      dbServices.auditService,
    ),
    customers: createCustomerRouter(
      dbServices.customerService,
      authed,
      dbServices.permissionBusinessService,
      dbServices.auditService,
    ),

    // Domain routers with authentication and permissions
    categories: createCategoryRouter(
      dbServices.categoryService,
      authed,
      dbServices.permissionBusinessService,
      dbServices.auditService,
    ),
    units: createUnitRouter(
      dbServices.unitService,
      authed,
      dbServices.permissionBusinessService,
      dbServices.auditService,
    ),
    company: createCompanyRouter(
      dbServices.companyService,
      authed,
      dbServices.permissionBusinessService,
      dbServices.auditService,
    ),
    branches: createBranchRouter(dbServices.branchService),
    location: createLocationRouter(
      dbServices.locationService,
      authed,
      dbServices.permissionBusinessService,
      dbServices.auditService,
    ),
    batches: createBatchRouter(dbServices.batchService),
    heldTransactions: createHeldTransactionRouter(
      dbServices.heldTransactionService,
    ),
  });
}

export type AppRouter = ReturnType<typeof createRouter>;
