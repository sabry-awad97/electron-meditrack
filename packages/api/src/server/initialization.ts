import {
  BatchDataService,
  CategoryDataService,
  CompanyDataService,
  BranchDataService,
  createDatabaseConnection,
  CustomerDataService,
  HeldTransactionDataService,
  LocationDataService,
  ProductDataService,
  UnitDataService,
  SessionDataService,
  AuditLogDataService,
  RoleDataService,
  PermissionDataService,
  UserDataService,
  PasswordResetDataService,
  type DatabaseConnection,
} from "@meditrack/db";
import { AuthService } from "./services/AuthService";
import { AuditService } from "./services/AuditService";
import { PermissionService } from "./services/PermissionService";
import { UserService } from "./services/UserService";
import { SaleService } from "./services/SaleService";

/**
 * Database Services Container
 *
 * Holds all initialized data services with database connection
 */
export interface DatabaseServices {
  connection: DatabaseConnection;
  categoryService: CategoryDataService;
  unitService: UnitDataService;
  companyService: CompanyDataService;
  branchService: BranchDataService;
  locationService: LocationDataService;
  productService: ProductDataService;
  batchService: BatchDataService;
  customerService: CustomerDataService;
  heldTransactionService: HeldTransactionDataService;
  // Authentication services
  userService: UserDataService;
  sessionService: SessionDataService;
  auditLogService: AuditLogDataService;
  roleService: RoleDataService;
  permissionService: PermissionDataService;
  passwordResetService: PasswordResetDataService;
  authService: AuthService;
  auditService: AuditService;
  permissionBusinessService: PermissionService;
  userBusinessService: UserService;
  saleBusinessService: SaleService;
}

/**
 * Initialize database connection and all data services
 *
 * @param databaseUrl - Database URL (file:// format for SQLite)
 */
export async function initializeDatabase(
  databaseUrl: string,
): Promise<DatabaseServices> {
  console.log("🔄 Initializing database connection...");
  console.log(`📁 Database URL: ${databaseUrl}`);

  // Create and connect to database
  const connection = createDatabaseConnection(databaseUrl);
  await connection.connect();

  console.log("🔄 Creating data services...");

  // Initialize data services
  const userService = new UserDataService(connection);
  const sessionService = new SessionDataService(connection);
  const auditLogService = new AuditLogDataService(connection);
  const roleService = new RoleDataService(connection);
  const permissionService = new PermissionDataService(connection);
  const passwordResetService = new PasswordResetDataService(connection);
  const branchService = new BranchDataService(connection);
  const categoryService = new CategoryDataService(connection);
  const unitService = new UnitDataService(connection);
  const companyService = new CompanyDataService(connection);
  const locationService = new LocationDataService(connection);
  const batchService = new BatchDataService(connection);
  const customerService = new CustomerDataService(connection);
  const heldTransactionService = new HeldTransactionDataService(connection);

  // Initialize services with dependencies
  const productService = new ProductDataService(connection, categoryService);

  // Initialize business services
  const authService = new AuthService(
    userService,
    sessionService,
    auditLogService,
    permissionService,
    branchService,
    passwordResetService,
  );
  const auditService = new AuditService(auditLogService);
  const permissionBusinessService = new PermissionService(
    permissionService,
    userService,
  );
  const userBusinessService = new UserService(
    userService,
    authService,
    auditLogService,
    roleService,
    sessionService,
    branchService,
  );
  const saleBusinessService = new SaleService(
    heldTransactionService,
    userService,
    auditLogService,
  );

  // Initialize all data services with connection
  const services: DatabaseServices = {
    connection,
    categoryService,
    unitService,
    companyService,
    branchService,
    locationService,
    productService,
    batchService,
    customerService,
    heldTransactionService,
    // Authentication services
    userService,
    sessionService,
    auditLogService,
    roleService,
    permissionService,
    passwordResetService,
    authService,
    auditService,
    permissionBusinessService,
    userBusinessService,
    saleBusinessService,
  };

  console.log("✅ Database services initialized successfully");

  return services;
}

/**
 * Cleanup database connection
 */
export async function cleanupDatabase(
  services: DatabaseServices,
): Promise<void> {
  console.log("🔄 Cleaning up database connection...");
  await services.connection.disconnect();
  console.log("✅ Database connection closed");
}
