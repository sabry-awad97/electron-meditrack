import type {
  Product,
  Category,
  ProductUnitConfig,
  Unit,
  UnitConversion,
  BranchInventory,
  ProductBatch,
} from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";
import type { BatchDataService } from "./BatchDataService";
import type { CategoryDataService } from "./CategoryDataService";
import type { DatabaseConnection } from "./DatabaseConnection";

type ProductWithRelations = Product & {
  category: Category;
  unitConfig:
    | (ProductUnitConfig & {
        baseUnit: Unit & {
          conversionsFrom: UnitConversion[];
          conversionsTo: UnitConversion[];
        };
      })
    | null;
  branchInventory: BranchInventory[];
};

/**
 * Product Data Access Service
 *
 * Handles all database operations for Product entities.
 * Manages pharmaceutical products with complex relationships.
 */
export class ProductDataService extends BaseDataService {
  constructor(
    connection: DatabaseConnection,
    private categoryDataService: CategoryDataService,
  ) {
    super(connection);
  }

  /**
   * Get products with optional search and category filtering
   * This method matches the expected interface from the router
   */
  async getProducts(
    params: {
      query: string | null;
      category: string | null;
    } | null,
  ): Promise<ProductWithRelations[]> {
    this.logOperation("getProducts", params);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.product.findMany({
          where: {
            isActive: true,
            ...(params?.category && { categoryId: params.category }),
            ...(params?.query && {
              OR: [
                {
                  name: {
                    contains: params.query,
                  },
                },
                {
                  sku: {
                    contains: params.query,
                  },
                },
                {
                  barcode: {
                    contains: params.query,
                  },
                },
              ],
            }),
          },
          include: {
            category: true,
            unitConfig: {
              include: {
                baseUnit: {
                  include: {
                    conversionsFrom: true,
                    conversionsTo: true,
                  },
                },
              },
            },
            branchInventory: {
              where: {
                isActive: true,
              },
            },
          },
          orderBy: { name: "asc" },
        }),
      "getProducts",
    );
  }

  /**
   * Get product by ID
   */
  async getProductById(id: string): Promise<ProductWithRelations | null> {
    this.logOperation("getProductById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.product.findUnique({
          where: { id },
          include: {
            category: true,
            unitConfig: {
              include: {
                baseUnit: {
                  include: {
                    conversionsFrom: true,
                    conversionsTo: true,
                  },
                },
              },
            },
            branchInventory: {
              where: {
                isActive: true,
              },
            },
          },
        }),
      "getProductById",
    );
  }

  /**
   * Get all unique product categories
   */
  async getCategories(): Promise<string[]> {
    this.logOperation("getCategories");

    return this.executeWithErrorHandling(async () => {
      const categories = await this.categoryDataService.getAllCategories();
      return ["All", ...categories.map((c) => c.name)];
    }, "getCategories");
  }

  /**
   * Get product by SKU/barcode with best batch (FEFO - First Expiry First Out)
   * Returns product with automatically selected batch based on earliest expiry date
   */
  async getProductWithBestBatch(
    identifier: string,
    batchDataService: BatchDataService,
  ): Promise<{
    product: ProductWithRelations;
    batch: ProductBatch | null;
  } | null> {
    this.logOperation("getProductWithBestBatch", { identifier });

    return this.executeWithErrorHandling(async () => {
      // Find product by SKU, barcode, or ID
      const product = await this.prisma.product.findFirst({
        where: {
          OR: [
            { sku: identifier },
            { barcode: identifier },
            { id: identifier },
          ],
          isActive: true,
        },
        include: {
          category: true,
          unitConfig: {
            include: {
              baseUnit: {
                include: {
                  conversionsFrom: true,
                  conversionsTo: true,
                },
              },
            },
          },
          branchInventory: {
            where: {
              isActive: true,
            },
          },
        },
      });

      if (!product) {
        return null;
      }

      // Get best batch for this product using BatchDataService
      const batch = await batchDataService.getBestBatchForProduct(product.id);

      return {
        product,
        batch,
      };
    }, "getProductWithBestBatch");
  }
}
