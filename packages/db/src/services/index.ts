/**
 * Data Access Layer - Public API
 *
 * This module provides a clean abstraction over database operations,
 * hiding Prisma implementation details from the API layer.
 */

export * from "./CategoryDataService";
export * from "./UnitDataService";
export * from "./CompanyDataService";
export * from "./BranchDataService";
export * from "./LocationDataService";
export * from "./ProductDataService";
export * from "./BatchDataService";
export * from "./CustomerDataService";
export * from "./HeldTransactionDataService";

// Authentication & Authorization Services
export * from "./SessionDataService";
export * from "./AuditLogDataService";
export * from "./RoleDataService";
export * from "./PermissionDataService";
export * from "./PasswordResetDataService";
export * from "./UserDataService";

// Re-export types that API layer needs
export type {
  Category,
  Unit,
  Company,
  Location,
  Product,
  ProductBatch,
  Customer,
  HeldTransaction,
  OrderLineItem,
  Payment,
  UnitConversion,
  ProductUnitConfig,
  CustomerBranch,
  Branch,
  // Authentication types
  User,
  Role,
  Permission,
  RolePermission,
  Session,
  AuditLog,
  PasswordResetToken,
  StaffMember,
} from "../../prisma/generated/client";

// Export extended types with relations
export type { UserWithRelations } from "./UserDataService";

// Export database connection utilities
export { createDatabaseConnection } from "./DatabaseConnection";
export type { DatabaseConnection } from "./DatabaseConnection";
