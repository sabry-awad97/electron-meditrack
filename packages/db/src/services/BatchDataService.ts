import type { ProductBatch } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Batch Data Access Service
 *
 * Handles all database operations for ProductBatch entities.
 * Implements FEFO (First Expiry, First Out) logic for inventory management.
 */
export class BatchDataService extends BaseDataService {
  /**
   * Get all batches for a specific product (FEFO sorted)
   */
  async getBatchesByProductId(productId: string): Promise<ProductBatch[]> {
    this.logOperation("getBatchesByProductId", { productId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findMany({
          where: { productId, isActive: true },
          include: { product: true },
          orderBy: { expiryDate: "asc" }, // FEFO: earliest expiry first
        }),
      "getBatchesByProductId",
    );
  }

  /**
   * Get active batches for a specific product (excluding expired, FEFO sorted)
   */
  async getActiveBatchesByProductId(
    productId: string,
  ): Promise<ProductBatch[]> {
    this.logOperation("getActiveBatchesByProductId", { productId });

    const now = new Date();

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findMany({
          where: {
            productId,
            isActive: true,
            expiryDate: { gt: now }, // Not expired
            quantity: { gt: 0 }, // Has stock
          },
          include: { product: true },
          orderBy: { expiryDate: "asc" }, // FEFO: earliest expiry first
        }),
      "getActiveBatchesByProductId",
    );
  }

  /**
   * Get batch by ID
   */
  async getBatchById(id: string): Promise<ProductBatch | null> {
    this.logOperation("getBatchById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findUnique({
          where: { id },
          include: { product: true },
        }),
      "getBatchById",
    );
  }

  /**
   * Get batch by product and batch number
   */
  async getBatchByNumber(
    productId: string,
    batchNumber: string,
  ): Promise<ProductBatch | null> {
    this.logOperation("getBatchByNumber", { productId, batchNumber });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findUnique({
          where: {
            productId_batchNumber: { productId, batchNumber },
          },
          include: { product: true },
        }),
      "getBatchByNumber",
    );
  }

  /**
   * Get all batches (FEFO sorted)
   */
  async getAllBatches(): Promise<ProductBatch[]> {
    this.logOperation("getAllBatches");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findMany({
          where: { isActive: true },
          include: { product: true },
          orderBy: { expiryDate: "asc" }, // FEFO: earliest expiry first
        }),
      "getAllBatches",
    );
  }

  /**
   * Get batches expiring within specified days
   */
  async getExpiringBatches(
    daysThreshold: number | null,
  ): Promise<ProductBatch[]> {
    const threshold = daysThreshold ?? 30;
    this.logOperation("getExpiringBatches", { daysThreshold: threshold });

    const now = new Date();
    const thresholdDate = new Date();
    thresholdDate.setDate(now.getDate() + threshold);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findMany({
          where: {
            isActive: true,
            expiryDate: {
              gt: now, // Not yet expired
              lte: thresholdDate, // Expiring within threshold
            },
          },
          include: { product: true },
          orderBy: { expiryDate: "asc" }, // FEFO: earliest expiry first
        }),
      "getExpiringBatches",
    );
  }

  /**
   * Get expired batches
   */
  async getExpiredBatches(): Promise<ProductBatch[]> {
    this.logOperation("getExpiredBatches");

    const now = new Date();

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findMany({
          where: {
            isActive: true,
            expiryDate: { lt: now }, // Expired
          },
          include: { product: true },
          orderBy: { expiryDate: "asc" },
        }),
      "getExpiredBatches",
    );
  }

  /**
   * Get best batch for product (FEFO - earliest expiry with stock)
   */
  async getBestBatchForProduct(
    productId: string,
  ): Promise<ProductBatch | null> {
    this.logOperation("getBestBatchForProduct", { productId });

    const now = new Date();

    return this.executeWithErrorHandling(
      () =>
        this.prisma.productBatch.findFirst({
          where: {
            productId,
            isActive: true,
            expiryDate: { gt: now }, // Not expired
            quantity: { gt: 0 }, // Has stock
          },
          include: { product: true },
          orderBy: { expiryDate: "asc" }, // FEFO: earliest expiry first
        }),
      "getBestBatchForProduct",
    );
  }
}
