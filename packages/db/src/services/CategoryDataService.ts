import type { Category } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Category Data Access Service
 *
 * Encapsulates all database operations for Category entities.
 * Provides a clean interface independent of Prisma implementation.
 */
export class CategoryDataService extends BaseDataService {
  /**
   * Get all active categories sorted by sort order
   */
  async getAllCategories(): Promise<Category[]> {
    this.logOperation("getAllCategories");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.category.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        }),
      "getAllCategories",
    );
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id: string): Promise<Category | null> {
    this.logOperation("getCategoryById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.category.findUnique({
          where: { id },
        }),
      "getCategoryById",
    );
  }

  /**
   * Get category by name
   */
  async getCategoryByName(name: string): Promise<Category | null> {
    this.logOperation("getCategoryByName", { name });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.category.findUnique({
          where: { name },
        }),
      "getCategoryByName",
    );
  }

  /**
   * Create new category
   */
  async createCategory(
    data: Omit<Category, "id" | "createdAt" | "updatedAt">,
  ): Promise<Category> {
    this.logOperation("createCategory", data);

    const nextSortOrder = await this.getNextSortOrder();

    return this.executeWithErrorHandling(
      () =>
        this.prisma.category.create({
          data: {
            ...data,
            // Auto-generate sort order if not provided
            sortOrder: data.sortOrder ?? nextSortOrder,
          },
        }),
      "createCategory",
    );
  }

  /**
   * Update existing category
   */
  async updateCategory(
    id: string,
    data: Partial<Omit<Category, "id" | "createdAt" | "updatedAt">>,
  ): Promise<Category | null> {
    this.logOperation("updateCategory", { id, data });

    return this.executeWithErrorHandling(async () => {
      try {
        return await this.prisma.category.update({
          where: { id },
          data,
        });
      } catch (error: any) {
        if (error.code === "P2025") {
          return null; // Record not found
        }
        throw error;
      }
    }, "updateCategory");
  }

  /**
   * Soft delete category (mark as inactive)
   */
  async deleteCategory(id: string): Promise<boolean> {
    this.logOperation("deleteCategory", { id });

    return this.executeWithErrorHandling(async () => {
      try {
        await this.prisma.category.update({
          where: { id },
          data: { isActive: false },
        });
        return true;
      } catch (error: any) {
        if (error.code === "P2025") {
          return false; // Record not found
        }
        throw error;
      }
    }, "deleteCategory");
  }

  /**
   * Get next available sort order
   */
  private async getNextSortOrder(): Promise<number> {
    const lastCategory = await this.prisma.category.findFirst({
      orderBy: { sortOrder: "desc" },
    });

    return (lastCategory?.sortOrder ?? 0) + 1;
  }
}
