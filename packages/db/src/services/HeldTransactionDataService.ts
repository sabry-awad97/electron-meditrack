import { BaseDataService } from "./BaseDataService";
import type { Prisma } from "../../prisma/generated/client";

// Define the include type for held transactions with all relations
const heldTransactionInclude = {
  branch: true,
  customer: {
    include: {
      phoneNumbers: true,
    },
  },
  cashier: {
    include: {
      phoneNumbers: true,
    },
  },
  orderLineItems: {
    include: {
      product: true,
      batch: true,
      unit: true,
    },
  },
  payments: true,
} satisfies Prisma.HeldTransactionInclude;

// Type for held transaction with all relations
type HeldTransactionWithRelations = Prisma.HeldTransactionGetPayload<{
  include: typeof heldTransactionInclude;
}>;

/**
 * Held Transaction Data Access Service
 *
 * Handles all database operations for HeldTransaction entities.
 * Manages transaction state, cart items, and payments with expiry logic.
 */
export class HeldTransactionDataService extends BaseDataService {
  /**
   * Get all held transactions (excluding resumed/expired)
   */
  async getHeldTransactions(): Promise<HeldTransactionWithRelations[]> {
    this.logOperation("getHeldTransactions");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.findMany({
          where: { status: "HELD" },
          include: heldTransactionInclude,
          orderBy: { createdAt: "desc" },
        }),
      "getHeldTransactions",
    );
  }

  /**
   * Get held transaction by ID
   */
  async getHeldTransactionById(
    id: string,
  ): Promise<HeldTransactionWithRelations | null> {
    this.logOperation("getHeldTransactionById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.findUnique({
          where: { id },
          include: heldTransactionInclude,
        }),
      "getHeldTransactionById",
    );
  }

  /**
   * Get held transaction by hold number
   */
  async getHeldTransactionByHoldNumber(
    holdNumber: string,
  ): Promise<HeldTransactionWithRelations | null> {
    this.logOperation("getHeldTransactionByHoldNumber", { holdNumber });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.findUnique({
          where: { holdNumber },
          include: heldTransactionInclude,
        }),
      "getHeldTransactionByHoldNumber",
    );
  }

  /**
   * Get held transactions by branch
   */
  async getHeldTransactionsByBranch(
    branchId: string,
  ): Promise<HeldTransactionWithRelations[]> {
    this.logOperation("getHeldTransactionsByBranch", { branchId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.findMany({
          where: { branchId, status: "HELD" },
          include: heldTransactionInclude,
          orderBy: { createdAt: "desc" },
        }),
      "getHeldTransactionsByBranch",
    );
  }

  /**
   * Hold a transaction
   */
  async holdTransaction(input: {
    branchId: string;
    customerId: string | null;
    cashierId: string;
    registerId: string;
    taxRate: number;
    additionalDiscountType: "PERCENT" | "FIXED" | null;
    additionalDiscountValue: number | null;
    subtotal: number;
    total: number;
    itemCount: number;
    orderLineItems: Array<{
      productId: string;
      unitId: string;
      batchId: string | null;
      quantity: number;
      unitQuantity: number;
      unitPrice: number;
      purchasePrice: number | null;
      basePurchasePrice: number | null;
      discountType: "PERCENT" | "FIXED" | null;
      discountValue: number | null;
      priority: "HIGH" | "MEDIUM" | "LOW" | null;
      notes: string | null;
      name: string;
      sku: string;
      price: number;
      unitName: string;
      baseStock: number;
      locationCode: string | null;
      companyName: string | null;
      batchNumber: string | null;
      expiryDate: string | null;
    }>;
    payments: Array<{
      method: "CASH" | "CARD" | "INSURANCE" | "DIGITAL";
      amount: number;
      reference: string | null;
    }>;
  }): Promise<HeldTransactionWithRelations> {
    this.logOperation("holdTransaction", input);

    return this.executeWithErrorHandling(async () => {
      return this.executeInTransaction(async (prisma) => {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours

        // Generate hold number
        const holdNumber = await this.generateHoldNumber(input.branchId);

        // Create held transaction
        const heldTransaction = await prisma.heldTransaction.create({
          data: {
            branchId: input.branchId,
            holdNumber,
            customerId: input.customerId,
            cashierId: input.cashierId,
            registerId: input.registerId,
            taxRate: input.taxRate,
            additionalDiscountType: input.additionalDiscountType,
            additionalDiscountValue: input.additionalDiscountValue,
            subtotal: input.subtotal,
            total: input.total,
            itemCount: input.itemCount,
            status: "HELD",
            expiresAt,
            // Create cart items
            orderLineItems: {
              create: input.orderLineItems,
            },
            // Create payments
            payments: {
              create: input.payments,
            },
          },
          include: heldTransactionInclude,
        });

        return heldTransaction;
      });
    }, "holdTransaction");
  }

  /**
   * Resume a held transaction
   */
  async resumeTransaction(
    id: string,
    resumedBy: string,
  ): Promise<{
    success: boolean;
    transaction: HeldTransactionWithRelations | null;
    message: string | null;
  }> {
    this.logOperation("resumeTransaction", { id, resumedBy });

    return this.executeWithErrorHandling(async () => {
      return this.executeInTransaction(async (prisma) => {
        const transaction = await prisma.heldTransaction.findUnique({
          where: { id },
          include: heldTransactionInclude,
        });

        if (!transaction) {
          return {
            success: false,
            transaction: null,
            message: "Transaction not found",
          };
        }

        if (transaction.status === "RESUMED") {
          return {
            success: false,
            transaction: null,
            message: "Transaction has already been resumed",
          };
        }

        if (transaction.status === "EXPIRED") {
          return {
            success: false,
            transaction: null,
            message: "Transaction has expired",
          };
        }

        // Check if expired
        const now = new Date();
        if (now > new Date(transaction.expiresAt)) {
          // Mark as expired
          await prisma.heldTransaction.update({
            where: { id },
            data: { status: "EXPIRED" },
          });
          return {
            success: false,
            transaction: null,
            message: "Transaction has expired",
          };
        }

        // Resume transaction
        const updated = await prisma.heldTransaction.update({
          where: { id },
          data: {
            status: "RESUMED",
            resumedAt: now,
            resumedBy,
          },
          include: heldTransactionInclude,
        });

        return {
          success: true,
          transaction: updated,
          message: null,
        };
      });
    }, "resumeTransaction");
  }

  /**
   * Update a held transaction
   */
  async updateHeldTransaction(
    id: string,
    data: Partial<{
      cashierId: string;
      customerId: string | null;
      status: "HELD" | "RESUMED" | "EXPIRED";
    }>,
  ): Promise<HeldTransactionWithRelations> {
    this.logOperation("updateHeldTransaction", { id, data });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.update({
          where: { id },
          data,
          include: heldTransactionInclude,
        }),
      "updateHeldTransaction",
    );
  }

  /**
   * Delete a held transaction
   */
  async deleteHeldTransaction(id: string): Promise<boolean> {
    this.logOperation("deleteHeldTransaction", { id });

    return this.executeWithErrorHandling(async () => {
      try {
        await this.prisma.heldTransaction.delete({
          where: { id },
        });
        return true;
      } catch (error: any) {
        if (error.code === "P2025") {
          return false; // Record not found
        }
        throw error;
      }
    }, "deleteHeldTransaction");
  }

  /**
   * Clean up expired transactions
   */
  async cleanupExpiredTransactions(): Promise<number> {
    this.logOperation("cleanupExpiredTransactions");

    return this.executeWithErrorHandling(async () => {
      const now = new Date();

      const result = await this.prisma.heldTransaction.updateMany({
        where: {
          status: "HELD",
          expiresAt: { lt: now },
        },
        data: {
          status: "EXPIRED",
        },
      });

      return result.count;
    }, "cleanupExpiredTransactions");
  }

  /**
   * Get expired transactions
   */
  async getExpiredTransactions(): Promise<HeldTransactionWithRelations[]> {
    this.logOperation("getExpiredTransactions");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.findMany({
          where: { status: "EXPIRED" },
          include: heldTransactionInclude,
          orderBy: { createdAt: "desc" },
        }),
      "getExpiredTransactions",
    );
  }

  /**
   * Get transactions expiring soon
   */
  async getTransactionsExpiringSoon(
    hoursThreshold = 2,
  ): Promise<HeldTransactionWithRelations[]> {
    this.logOperation("getTransactionsExpiringSoon", { hoursThreshold });

    const now = new Date();
    const thresholdTime = new Date(
      now.getTime() + hoursThreshold * 60 * 60 * 1000,
    );

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.findMany({
          where: {
            status: "HELD",
            expiresAt: {
              gt: now, // Not yet expired
              lte: thresholdTime, // Expiring within threshold
            },
          },
          include: heldTransactionInclude,
          orderBy: { expiresAt: "asc" },
        }),
      "getTransactionsExpiringSoon",
    );
  }

  /**
   * Get held transaction statistics
   */
  async getHeldTransactionStatistics(): Promise<{
    totalHeld: number;
    totalResumed: number;
    totalExpired: number;
    expiringSoon: number;
    averageHoldTime: number;
  }> {
    this.logOperation("getHeldTransactionStatistics");

    const now = new Date();
    const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    return this.executeWithErrorHandling(async () => {
      const [held, resumed, expired, expiringSoon, _avgHoldTime] =
        await Promise.all([
          this.prisma.heldTransaction.count({ where: { status: "HELD" } }),
          this.prisma.heldTransaction.count({ where: { status: "RESUMED" } }),
          this.prisma.heldTransaction.count({ where: { status: "EXPIRED" } }),
          this.prisma.heldTransaction.count({
            where: {
              status: "HELD",
              expiresAt: { gt: now, lte: twoHoursFromNow },
            },
          }),
          this.prisma.heldTransaction.aggregate({
            where: { status: "RESUMED", resumedAt: { not: null } },
            _avg: {
              // This would need a computed field for hold duration
              // For now, return 0 as placeholder
            },
          }),
        ]);

      return {
        totalHeld: held,
        totalResumed: resumed,
        totalExpired: expired,
        expiringSoon: expiringSoon,
        averageHoldTime: 0, // Placeholder - would need computed field
      };
    }, "getHeldTransactionStatistics");
  }

  /**
   * Generate unique hold number
   */
  private async generateHoldNumber(branchId: string): Promise<string> {
    // Get branch code for hold number
    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });

    const branchCode = branch?.code || "BR";
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0]?.replace(/-/g, "");

    // Get count of holds today for this branch
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const todayCount = await this.prisma.heldTransaction.count({
      where: {
        branchId,
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const sequence = (todayCount + 1).toString().padStart(3, "0");
    return `HOLD-${branchCode}-${dateStr}-${sequence}`;
  }

  /**
   * Get held transactions with filters
   */
  async getHeldTransactionsWithFilters(filters: {
    branchId: string | null;
    customerId: string | null;
    cashierId: string | null;
    status: string | null;
    dateFrom: Date | null;
    dateTo: Date | null;
  }): Promise<HeldTransactionWithRelations[]> {
    this.logOperation("getHeldTransactionsWithFilters", filters);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.heldTransaction.findMany({
          where: {
            ...(filters.branchId && { branchId: filters.branchId }),
            ...(filters.customerId && { customerId: filters.customerId }),
            ...(filters.cashierId && { cashierId: filters.cashierId }),
            ...(filters.status && { status: filters.status as any }),
            ...(filters.dateFrom && {
              createdAt: { gte: filters.dateFrom },
            }),
            ...(filters.dateTo && {
              createdAt: { lte: filters.dateTo },
            }),
          },
          include: heldTransactionInclude,
          orderBy: { createdAt: "desc" },
        }),
      "getHeldTransactionsWithFilters",
    );
  }
}
