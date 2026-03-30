import type {
  HeldTransactionDataService,
  AuditLogDataService,
  UserDataService,
} from "@meditrack/db";
import type { ActionContext } from "@meditrack/schema";
import { Logger } from "@meditrack/logger";

/**
 * Sale Service
 *
 * Handles business logic for sale transactions and ownership transfers
 */
export class SaleService {
  private readonly logger = new Logger("SaleService");

  constructor(
    private heldTransactionDataService: HeldTransactionDataService,
    private userDataService: UserDataService,
    private auditLogDataService: AuditLogDataService,
  ) {}

  /**
   * Transfer ownership of held transactions from one user to another
   *
   * Validates:
   * - All transactions must be HELD status
   * - All transactions belong to fromUserId
   * - Target user exists and is active
   * - Cannot transfer to same user
   *
   * Updates cashierId for all transactions and creates audit log for each
   */
  async transferOwnership(
    transactionIds: string[],
    fromUserId: string,
    toUserId: string,
    reason: string | null,
    auditContext: ActionContext,
  ): Promise<{ count: number; success: boolean }> {
    this.logger.info("Transferring transaction ownership", {
      transactionIds,
      fromUserId,
      toUserId,
      transferredBy: auditContext.userId,
      reason,
    });

    // Validate: Cannot transfer to same user
    if (fromUserId === toUserId) {
      throw new Error("Cannot transfer transactions to the same user");
    }

    // Validate: Target user exists and is active
    const toUser = await this.userDataService.getUserById(toUserId);
    if (!toUser) {
      throw new Error("Target user not found");
    }
    if (!toUser.isActive) {
      throw new Error("Target user is not active");
    }

    // Validate: From user exists
    const fromUser = await this.userDataService.getUserById(fromUserId);
    if (!fromUser) {
      throw new Error("Source user not found");
    }

    // Fetch all transactions
    const transactions = await Promise.all(
      transactionIds.map((id) =>
        this.heldTransactionDataService.getHeldTransactionById(id),
      ),
    );

    // Validate: All transactions exist
    const missingTransactions = transactions
      .map((t, i) => (t === null ? transactionIds[i] : null))
      .filter((id) => id !== null);

    if (missingTransactions.length > 0) {
      throw new Error(
        `Transactions not found: ${missingTransactions.join(", ")}`,
      );
    }

    // Validate: All transactions must be HELD status
    const nonHeldTransactions = transactions.filter(
      (t) => t && t.status !== "HELD",
    );
    if (nonHeldTransactions.length > 0) {
      const ids = nonHeldTransactions.map((t) => t?.id).join(", ");
      throw new Error(
        `All transactions must be HELD status. Non-HELD transactions: ${ids}`,
      );
    }

    // Validate: All transactions belong to fromUserId
    const notOwnedTransactions = transactions.filter(
      (t) => t && t.cashierId !== fromUserId,
    );
    if (notOwnedTransactions.length > 0) {
      const ids = notOwnedTransactions.map((t) => t?.id).join(", ");
      throw new Error(
        `All transactions must belong to the source user. Transactions not owned by source user: ${ids}`,
      );
    }

    // Update cashierId for all transactions and create audit logs
    let count = 0;
    for (const transaction of transactions) {
      if (!transaction) continue;

      // Update the transaction
      await this.heldTransactionDataService.updateHeldTransaction(
        transaction.id,
        {
          cashierId: toUserId,
        },
      );

      // Create audit log for this transaction
      await this.auditLogDataService.createAuditLog({
        userId: auditContext.userId,
        username: auditContext.username,
        branchId: transaction.branchId,
        action: "TRANSACTION_OWNERSHIP_TRANSFERRED",
        resource: "held_transaction",
        resourceId: transaction.id,
        details: JSON.stringify({
          holdNumber: transaction.holdNumber,
          fromUserId,
          fromUsername: fromUser.username,
          toUserId,
          toUsername: toUser.username,
          reason: reason || null,
        }),
        ipAddress: auditContext.ipAddress,
        userAgent: null,
        success: true,
        errorMessage: null,
      });

      count++;
    }

    this.logger.info("Transaction ownership transferred successfully", {
      count,
      fromUserId,
      toUserId,
    });

    return { count, success: true };
  }
}
