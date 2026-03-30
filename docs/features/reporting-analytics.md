# Reporting & Analytics System

## 🧠 Feature Design: Comprehensive Reporting & Business Intelligence

### [UNDERSTAND]

**Framing:** Implement comprehensive reporting and analytics system with pre-computed metrics, background job processing, caching strategies, and real-time dashboards for sales, inventory, financial, and compliance reporting while maintaining performance at scale.

**Affected Layers:**

- Database schema (ReportCache, ScheduledReport, ReportSubscription models)
- Services (ReportService, DashboardService, MetricsService, ExportService)
- API routers (reportRouter, dashboardRouter, metricsRouter)
- Background jobs (report generation, metric aggregation, cache refresh)
- UI (dashboards, report viewers, export tools, charts)
- Caching layer (Redis or in-memory for metrics)

**Creative Constraint:** Must handle large datasets efficiently (avoid real-time aggregation), support scheduled report generation, enable data export (PDF/Excel/CSV), and provide both real-time dashboards and historical reports while working offline-first.

---

### [ANALYZE]

**Approach:** Technical Lens Matrix + Performance-First Design + Jobs-to-be-Done (manager/accountant/pharmacist/compliance officer perspectives)

**Assumptions:**

- Reports are generated as background jobs (not on-demand for large datasets)
- Metrics are pre-computed and cached (refresh periodically)
- Real-time dashboards show cached data (acceptable 5-15 minute lag)
- Historical reports are immutable once generated
- Export formats: PDF (receipts/invoices), Excel (data analysis), CSV (raw data)
- Compliance reports follow specific regulatory formats
- Multi-branch reports aggregate data from all branches

**Dependencies:**

- Requires completed sales data (SaleTransaction)
- Depends on inventory tracking (BranchInventory, ProductBatch)
- Needs audit logs for compliance reports
- May need external reporting libraries (PDF generation, Excel export)
- Requires job scheduler for background processing

---

## [STRATEGIZE] - Implementation Design

### 📊 Database Schema

#### Reporting Models

```prisma
/// Cached report data for performance
model ReportCache {
  id          String       @id @default(uuid())
  reportType  ReportType
  branchId    String?      // Null for multi-branch reports
  startDate   DateTime
  endDate     DateTime
  data        String       // JSON string with report data
  generatedAt DateTime     @default(now())
  expiresAt   DateTime
  createdAt   DateTime     @default(now())

  // Relations
  branch Branch? @relation(fields: [branchId], references: [id])

  @@index([reportType])
  @@index([branchId])
  @@index([startDate, endDate])
  @@index([expiresAt])
}

/// Scheduled report configuration
model ScheduledReport {
  id          String         @id @default(uuid())
  name        String
  reportType  ReportType
  branchId    String?
  schedule    String         // Cron expression
  format      ExportFormat   // PDF, EXCEL, CSV
  recipients  String         // JSON array of email addresses
  filters     String?        // JSON string with report filters
  isActive    Boolean        @default(true)
  lastRunAt   DateTime?
  nextRunAt   DateTime?
  createdBy   String
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt

  // Relations
  branch Branch? @relation(fields: [branchId], references: [id])
  runs   ScheduledReportRun[]

  @@index([branchId])
  @@index([isActive])
  @@index([nextRunAt])
}

/// Scheduled report execution history
model ScheduledReportRun {
  id                String          @id @default(uuid())
  scheduledReportId String
  status            ReportRunStatus @default(PENDING)
  startedAt         DateTime?
  completedAt       DateTime?
  filePath          String?         // Path to generated file
  errorMessage      String?
  createdAt         DateTime        @default(now())

  // Relations
  scheduledReport ScheduledReport @relation(fields: [scheduledReportId], references: [id], onDelete: Cascade)

  @@index([scheduledReportId])
  @@index([status])
  @@index([createdAt])
}

/// Dashboard widget configuration
model DashboardWidget {
  id         String     @id @default(uuid())
  userId     String
  widgetType WidgetType
  position   Int        // Display order
  config     String     // JSON string with widget configuration
  isVisible  Boolean    @default(true)
  createdAt  DateTime   @default(now())
  updatedAt  DateTime   @updatedAt

  @@index([userId])
  @@index([position])
}

/// Pre-computed metrics for dashboards
model MetricSnapshot {
  id         String     @id @default(uuid())
  branchId   String?
  metricType MetricType
  period     String     // e.g., "2026-03-16", "2026-03-W11", "2026-03"
  value      Float
  metadata   String?    // JSON string with additional data
  createdAt  DateTime   @default(now())

  // Relations
  branch Branch? @relation(fields: [branchId], references: [id])

  @@unique([branchId, metricType, period])
  @@index([branchId])
  @@index([metricType])
  @@index([period])
}

/// Enums
enum ReportType {
  SALES_SUMMARY
  SALES_DETAIL
  INVENTORY_VALUATION
  INVENTORY_MOVEMENT
  EXPIRY_REPORT
  DEAD_STOCK
  FINANCIAL_SUMMARY
  PROFIT_LOSS
  TAX_REPORT
  PAYMENT_METHOD_BREAKDOWN
  CASHIER_PERFORMANCE
  CUSTOMER_ANALYSIS
  PRODUCT_PERFORMANCE
  COMPLIANCE_DEA
  COMPLIANCE_PDMP
  AUDIT_LOG
  RECONCILIATION_SUMMARY
}

enum ExportFormat {
  PDF
  EXCEL
  CSV
  JSON
}

enum ReportRunStatus {
  PENDING
  RUNNING
  COMPLETED
  FAILED
}

enum WidgetType {
  SALES_TODAY
  SALES_CHART
  TOP_PRODUCTS
  LOW_STOCK
  EXPIRING_SOON
  CASHIER_PERFORMANCE
  PAYMENT_METHODS
  RECENT_TRANSACTIONS
}

enum MetricType {
  DAILY_SALES
  DAILY_TRANSACTIONS
  DAILY_CUSTOMERS
  WEEKLY_SALES
  MONTHLY_SALES
  INVENTORY_VALUE
  LOW_STOCK_COUNT
  EXPIRING_COUNT
  AVERAGE_TRANSACTION
  PROFIT_MARGIN
}
```

#### Schema Updates

```prisma
// Add to Branch model
model Branch {
  // ... existing fields

  // Relations
  reportCaches      ReportCache[]
  scheduledReports  ScheduledReport[]
  metricSnapshots   MetricSnapshot[]
}
```

---

### 🏗️ Service Layer Architecture

#### ReportService

```typescript
import { PrismaClient } from "@prisma/client";
import { EventBus } from "../core/EventBus";
import { AuditService } from "./AuditService";

/**
 * ReportService
 * Handles report generation with caching and background processing
 * CRITICAL: Never run real-time aggregation on large datasets
 */
export class ReportService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private auditService: AuditService,
    private exportService: ExportService,
  ) {}

  // ============================================================================
  // SALES REPORTS
  // ============================================================================

  /**
   * Generate sales summary report
   * Pre-computes metrics and caches result
   */
  async generateSalesSummary(
    branchId: string,
    startDate: Date,
    endDate: Date,
    useCache: boolean = true,
  ): Promise<SalesSummaryReport> {
    // Check cache first
    if (useCache) {
      const cached = await this.getCachedReport(
        "SALES_SUMMARY",
        branchId,
        startDate,
        endDate,
      );
      if (cached) {
        return JSON.parse(cached.data);
      }
    }

    // Generate report
    const report = await this.computeSalesSummary(branchId, startDate, endDate);

    // Cache result
    await this.cacheReport(
      "SALES_SUMMARY",
      branchId,
      startDate,
      endDate,
      report,
      60 * 60 * 1000, // 1 hour TTL
    );

    return report;
  }

  /**
   * Compute sales summary (expensive operation)
   */
  private async computeSalesSummary(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<SalesSummaryReport> {
    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        payments: true,
        items: true,
      },
    });

    const refunds = await this.prisma.refund.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: "COMPLETED",
      },
    });

    // Calculate metrics
    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalRefunds = refunds.reduce((sum, r) => sum + r.total, 0);
    const netSales = totalSales - totalRefunds;
    const totalDiscount = sales.reduce((sum, s) => sum + s.totalDiscount, 0);
    const totalTax = sales.reduce((sum, s) => sum + s.taxAmount, 0);
    const transactionCount = sales.length;
    const averageTransaction =
      transactionCount > 0 ? netSales / transactionCount : 0;

    // Group by payment method
    const paymentsByMethod = sales
      .flatMap((s) => s.payments)
      .reduce(
        (acc, p) => {
          acc[p.method] = (acc[p.method] || 0) + p.amount;
          return acc;
        },
        {} as Record<string, number>,
      );

    // Group by hour
    const salesByHour = sales.reduce(
      (acc, s) => {
        const hour = new Date(s.createdAt).getHours();
        acc[hour] = (acc[hour] || 0) + s.total;
        return acc;
      },
      {} as Record<number, number>,
    );

    // Top products
    const productSales = sales
      .flatMap((s) => s.items)
      .reduce(
        (acc, item) => {
          const key = item.productId;
          if (!acc[key]) {
            acc[key] = {
              productId: item.productId,
              productName: item.productName,
              quantity: 0,
              revenue: 0,
            };
          }
          acc[key].quantity += item.quantity;
          acc[key].revenue += item.lineTotal;
          return acc;
        },
        {} as Record<string, any>,
      );

    const topProducts = Object.values(productSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    return {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      summary: {
        totalSales,
        totalRefunds,
        netSales,
        totalDiscount,
        totalTax,
        transactionCount,
        refundCount: refunds.length,
        averageTransaction,
      },
      paymentsByMethod,
      salesByHour,
      topProducts,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Generate sales detail report (with pagination)
   */
  async generateSalesDetail(
    branchId: string,
    startDate: Date,
    endDate: Date,
    page: number = 1,
    pageSize: number = 100,
  ): Promise<SalesDetailReport> {
    const skip = (page - 1) * pageSize;

    const [sales, totalCount] = await Promise.all([
      this.prisma.saleTransaction.findMany({
        where: {
          branchId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          payments: true,
          customer: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: pageSize,
      }),
      this.prisma.saleTransaction.count({
        where: {
          branchId,
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
    ]);

    return {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSize),
      },
      sales: sales.map((s) => ({
        receiptNumber: s.receiptNumber,
        date: s.createdAt.toISOString(),
        cashier: s.cashierName,
        customer: s.customerName,
        items: s.items.map((i) => ({
          product: i.productName,
          quantity: i.unitQuantity,
          unit: i.unitName,
          unitPrice: i.unitPrice,
          discount: i.discountValue,
          lineTotal: i.lineTotal,
        })),
        subtotal: s.subtotal,
        discount: s.totalDiscount,
        tax: s.taxAmount,
        total: s.total,
        payments: s.payments.map((p) => ({
          method: p.method,
          amount: p.amount,
        })),
      })),
      generatedAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // INVENTORY REPORTS
  // ============================================================================

  /**
   * Generate inventory valuation report
   */
  async generateInventoryValuation(
    branchId: string,
    useCache: boolean = true,
  ): Promise<InventoryValuationReport> {
    if (useCache) {
      const cached = await this.getCachedReport(
        "INVENTORY_VALUATION",
        branchId,
        new Date(),
        new Date(),
      );
      if (cached) {
        return JSON.parse(cached.data);
      }
    }

    const inventory = await this.prisma.branchInventory.findMany({
      where: {
        branchId,
        isActive: true,
      },
      include: {
        product: {
          include: {
            batches: {
              where: {
                isActive: true,
                quantity: {
                  gt: 0,
                },
              },
              orderBy: {
                expiryDate: "asc",
              },
            },
          },
        },
      },
    });

    const items = inventory.map((inv) => {
      const product = inv.product;
      const totalValue = inv.stock * product.price;

      // Calculate cost (from batches)
      const totalCost = product.batches.reduce((sum, batch) => {
        return sum + batch.quantity * batch.purchasePrice;
      }, 0);

      const averageCost = inv.stock > 0 ? totalCost / inv.stock : 0;
      const potentialProfit = totalValue - totalCost;

      return {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        category: product.categoryId,
        stock: inv.stock,
        unitPrice: product.price,
        averageCost,
        totalValue,
        totalCost,
        potentialProfit,
        batches: product.batches.map((b) => ({
          batchNumber: b.batchNumber,
          quantity: b.quantity,
          expiryDate: b.expiryDate.toISOString(),
          purchasePrice: b.purchasePrice,
        })),
      };
    });

    const totalValue = items.reduce((sum, i) => sum + i.totalValue, 0);
    const totalCost = items.reduce((sum, i) => sum + i.totalCost, 0);
    const potentialProfit = totalValue - totalCost;
    const profitMargin =
      totalValue > 0 ? (potentialProfit / totalValue) * 100 : 0;

    const report = {
      branchId,
      summary: {
        totalItems: items.length,
        totalUnits: items.reduce((sum, i) => sum + i.stock, 0),
        totalValue,
        totalCost,
        potentialProfit,
        profitMargin,
      },
      items,
      generatedAt: new Date().toISOString(),
    };

    await this.cacheReport(
      "INVENTORY_VALUATION",
      branchId,
      new Date(),
      new Date(),
      report,
      30 * 60 * 1000, // 30 minutes TTL
    );

    return report;
  }

  /**
   * Generate expiry report
   */
  async generateExpiryReport(
    branchId: string,
    daysAhead: number = 90,
  ): Promise<ExpiryReport> {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    const batches = await this.prisma.productBatch.findMany({
      where: {
        branchId,
        isActive: true,
        quantity: {
          gt: 0,
        },
        expiryDate: {
          gte: today,
          lte: futureDate,
        },
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
      orderBy: {
        expiryDate: "asc",
      },
    });

    // Group by expiry window
    const expired = batches.filter((b) => b.expiryDate < today);
    const expiring30 = batches.filter((b) => {
      const days = Math.ceil(
        (b.expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      return days >= 0 && days <= 30;
    });
    const expiring60 = batches.filter((b) => {
      const days = Math.ceil(
        (b.expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      return days > 30 && days <= 60;
    });
    const expiring90 = batches.filter((b) => {
      const days = Math.ceil(
        (b.expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      return days > 60 && days <= 90;
    });

    const formatBatch = (batch: any) => ({
      productId: batch.product.id,
      productName: batch.product.name,
      sku: batch.product.sku,
      category: batch.product.category.name,
      batchNumber: batch.batchNumber,
      quantity: batch.quantity,
      expiryDate: batch.expiryDate.toISOString(),
      daysUntilExpiry: Math.ceil(
        (batch.expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      ),
      value: batch.quantity * batch.purchasePrice,
    });

    return {
      branchId,
      reportDate: today.toISOString(),
      summary: {
        expiredCount: expired.length,
        expiring30Count: expiring30.length,
        expiring60Count: expiring60.length,
        expiring90Count: expiring90.length,
        totalValue: batches.reduce(
          (sum, b) => sum + b.quantity * b.purchasePrice,
          0,
        ),
      },
      expired: expired.map(formatBatch),
      expiring30: expiring30.map(formatBatch),
      expiring60: expiring60.map(formatBatch),
      expiring90: expiring90.map(formatBatch),
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Generate dead stock report
   */
  async generateDeadStockReport(
    branchId: string,
    daysSinceLastSale: number = 90,
  ): Promise<DeadStockReport> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysSinceLastSale);

    // Get all products with inventory
    const inventory = await this.prisma.branchInventory.findMany({
      where: {
        branchId,
        isActive: true,
        stock: {
          gt: 0,
        },
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
    });

    // Check last sale date for each product
    const deadStock = await Promise.all(
      inventory.map(async (inv) => {
        const lastSale = await this.prisma.saleTransactionItem.findFirst({
          where: {
            productId: inv.product.id,
            saleTransaction: {
              branchId,
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        });

        const lastSaleDate = lastSale?.createdAt;
        const daysSinceLastSale = lastSaleDate
          ? Math.ceil(
              (new Date().getTime() - lastSaleDate.getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : null;

        // Consider dead stock if no sales in specified period
        if (!lastSaleDate || lastSaleDate < cutoffDate) {
          return {
            productId: inv.product.id,
            productName: inv.product.name,
            sku: inv.product.sku,
            category: inv.product.category.name,
            stock: inv.stock,
            value: inv.stock * inv.product.price,
            lastSaleDate: lastSaleDate?.toISOString() || null,
            daysSinceLastSale,
          };
        }

        return null;
      }),
    );

    const items = deadStock.filter(Boolean) as any[];

    return {
      branchId,
      reportDate: new Date().toISOString(),
      daysSinceLastSale,
      summary: {
        itemCount: items.length,
        totalUnits: items.reduce((sum, i) => sum + i.stock, 0),
        totalValue: items.reduce((sum, i) => sum + i.value, 0),
      },
      items: items.sort((a, b) => b.value - a.value),
      generatedAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // FINANCIAL REPORTS
  // ============================================================================

  /**
   * Generate profit & loss report
   */
  async generateProfitLossReport(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<ProfitLossReport> {
    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        items: true,
      },
    });

    const refunds = await this.prisma.refund.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: "COMPLETED",
      },
    });

    // Calculate revenue
    const grossRevenue = sales.reduce((sum, s) => sum + s.total, 0);
    const refundAmount = refunds.reduce((sum, r) => sum + r.total, 0);
    const netRevenue = grossRevenue - refundAmount;

    // Calculate cost of goods sold (COGS)
    const cogs = sales.reduce((sum, s) => {
      return (
        sum +
        s.items.reduce((itemSum, item) => {
          return itemSum + (item.purchasePrice || 0) * item.quantity;
        }, 0)
      );
    }, 0);

    // Calculate gross profit
    const grossProfit = netRevenue - cogs;
    const grossProfitMargin =
      netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;

    // Operating expenses (placeholder - would come from expense tracking)
    const operatingExpenses = 0; // TODO: Implement expense tracking

    // Net profit
    const netProfit = grossProfit - operatingExpenses;
    const netProfitMargin = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;

    return {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      revenue: {
        grossRevenue,
        refunds: refundAmount,
        netRevenue,
      },
      costs: {
        cogs,
        operatingExpenses,
        totalCosts: cogs + operatingExpenses,
      },
      profit: {
        grossProfit,
        grossProfitMargin,
        netProfit,
        netProfitMargin,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Generate tax report
   */
  async generateTaxReport(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<TaxReport> {
    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const refunds = await this.prisma.refund.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: "COMPLETED",
      },
    });

    const totalTaxCollected = sales.reduce((sum, s) => sum + s.taxAmount, 0);
    const totalTaxRefunded = refunds.reduce((sum, r) => sum + r.taxAmount, 0);
    const netTaxCollected = totalTaxCollected - totalTaxRefunded;

    // Group by tax rate
    const taxByRate = sales.reduce(
      (acc, s) => {
        const rate = s.taxRate;
        if (!acc[rate]) {
          acc[rate] = {
            rate,
            taxableAmount: 0,
            taxAmount: 0,
            transactionCount: 0,
          };
        }
        acc[rate].taxableAmount += s.subtotal - s.totalDiscount;
        acc[rate].taxAmount += s.taxAmount;
        acc[rate].transactionCount += 1;
        return acc;
      },
      {} as Record<number, any>,
    );

    return {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      summary: {
        totalTaxCollected,
        totalTaxRefunded,
        netTaxCollected,
        transactionCount: sales.length,
      },
      byRate: Object.values(taxByRate),
      generatedAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // PERFORMANCE REPORTS
  // ============================================================================

  /**
   * Generate cashier performance report
   */
  async generateCashierPerformance(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<CashierPerformanceReport> {
    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const cashierStats = sales.reduce(
      (acc, s) => {
        const cashierId = s.cashierId;
        if (!acc[cashierId]) {
          acc[cashierId] = {
            cashierId,
            cashierName: s.cashierName,
            transactionCount: 0,
            totalSales: 0,
            totalDiscount: 0,
            averageTransaction: 0,
          };
        }
        acc[cashierId].transactionCount += 1;
        acc[cashierId].totalSales += s.total;
        acc[cashierId].totalDiscount += s.totalDiscount;
        return acc;
      },
      {} as Record<string, any>,
    );

    // Calculate averages
    Object.values(cashierStats).forEach((stats: any) => {
      stats.averageTransaction = stats.totalSales / stats.transactionCount;
    });

    return {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      cashiers: Object.values(cashierStats).sort(
        (a: any, b: any) => b.totalSales - a.totalSales,
      ),
      generatedAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // CACHING
  // ============================================================================

  /**
   * Get cached report
   */
  private async getCachedReport(
    reportType: string,
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<any | null> {
    const cached = await this.prisma.reportCache.findFirst({
      where: {
        reportType: reportType as any,
        branchId,
        startDate: {
          lte: startDate,
        },
        endDate: {
          gte: endDate,
        },
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        generatedAt: "desc",
      },
    });

    return cached;
  }

  /**
   * Cache report
   */
  private async cacheReport(
    reportType: string,
    branchId: string,
    startDate: Date,
    endDate: Date,
    data: any,
    ttl: number,
  ): Promise<void> {
    const expiresAt = new Date(Date.now() + ttl);

    await this.prisma.reportCache.create({
      data: {
        reportType: reportType as any,
        branchId,
        startDate,
        endDate,
        data: JSON.stringify(data),
        expiresAt,
      },
    });
  }

  /**
   * Clear expired cache entries
   */
  async clearExpiredCache(): Promise<number> {
    const result = await this.prisma.reportCache.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });

    return result.count;
  }
}
```

---

#### DashboardService

```typescript
/**
 * DashboardService
 * Provides real-time dashboard metrics with caching
 */
export class DashboardService {
  constructor(
    private prisma: PrismaClient,
    private metricsService: MetricsService,
  ) {}

  /**
   * Get today's sales metrics
   */
  async getTodayMetrics(branchId: string): Promise<TodayMetrics> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();

    const [sales, refunds] = await Promise.all([
      this.prisma.saleTransaction.findMany({
        where: {
          branchId,
          createdAt: {
            gte: today,
            lte: now,
          },
        },
        include: {
          payments: true,
        },
      }),
      this.prisma.refund.findMany({
        where: {
          branchId,
          createdAt: {
            gte: today,
            lte: now,
          },
          status: "COMPLETED",
        },
      }),
    ]);

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalRefunds = refunds.reduce((sum, r) => sum + r.total, 0);
    const netSales = totalSales - totalRefunds;

    return {
      totalSales,
      totalRefunds,
      netSales,
      transactionCount: sales.length,
      refundCount: refunds.length,
      averageTransaction: sales.length > 0 ? totalSales / sales.length : 0,
    };
  }

  /**
   * Get sales chart data (hourly for today)
   */
  async getSalesChartData(branchId: string): Promise<ChartData> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: today,
        },
      },
    });

    const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      sales: 0,
      transactions: 0,
    }));

    sales.forEach((s) => {
      const hour = new Date(s.createdAt).getHours();
      hourlyData[hour].sales += s.total;
      hourlyData[hour].transactions += 1;
    });

    return {
      labels: hourlyData.map((d) => `${d.hour}:00`),
      datasets: [
        {
          label: "Sales",
          data: hourlyData.map((d) => d.sales),
        },
        {
          label: "Transactions",
          data: hourlyData.map((d) => d.transactions),
        },
      ],
    };
  }

  /**
   * Get top products for period
   */
  async getTopProducts(
    branchId: string,
    days: number = 7,
  ): Promise<TopProduct[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const items = await this.prisma.saleTransactionItem.findMany({
      where: {
        saleTransaction: {
          branchId,
          createdAt: {
            gte: startDate,
          },
        },
      },
      include: {
        product: true,
      },
    });

    const productStats = items.reduce(
      (acc, item) => {
        const key = item.productId;
        if (!acc[key]) {
          acc[key] = {
            productId: item.productId,
            productName: item.productName,
            quantity: 0,
            revenue: 0,
          };
        }
        acc[key].quantity += item.quantity;
        acc[key].revenue += item.lineTotal;
        return acc;
      },
      {} as Record<string, any>,
    );

    return Object.values(productStats)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }

  /**
   * Get low stock alerts
   */
  async getLowStockAlerts(branchId: string): Promise<LowStockAlert[]> {
    const inventory = await this.prisma.branchInventory.findMany({
      where: {
        branchId,
        isActive: true,
      },
      include: {
        product: true,
      },
    });

    return inventory
      .filter((inv) => inv.stock <= inv.minStock)
      .map((inv) => ({
        productId: inv.product.id,
        productName: inv.product.name,
        sku: inv.product.sku,
        currentStock: inv.stock,
        minStock: inv.minStock,
        deficit: inv.minStock - inv.stock,
      }))
      .sort((a, b) => b.deficit - a.deficit);
  }

  /**
   * Get expiring soon items
   */
  async getExpiringSoon(
    branchId: string,
    days: number = 30,
  ): Promise<ExpiringItem[]> {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + days);

    const batches = await this.prisma.productBatch.findMany({
      where: {
        branchId,
        isActive: true,
        quantity: {
          gt: 0,
        },
        expiryDate: {
          gte: today,
          lte: futureDate,
        },
      },
      include: {
        product: true,
      },
      orderBy: {
        expiryDate: "asc",
      },
    });

    return batches.map((b) => ({
      productId: b.product.id,
      productName: b.product.name,
      batchNumber: b.batchNumber,
      quantity: b.quantity,
      expiryDate: b.expiryDate.toISOString(),
      daysUntilExpiry: Math.ceil(
        (b.expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      ),
    }));
  }
}
```

---

#### MetricsService

```typescript
/**
 * MetricsService
 * Pre-computes and caches metrics for dashboards
 * Runs as background job
 */
export class MetricsService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
  ) {}

  /**
   * Compute and store daily metrics
   * Should run at end of day
   */
  async computeDailyMetrics(branchId: string, date: Date): Promise<void> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const [sales, customers] = await Promise.all([
      this.prisma.saleTransaction.findMany({
        where: {
          branchId,
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      }),
      this.prisma.saleTransaction.findMany({
        where: {
          branchId,
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
          customerId: {
            not: null,
          },
        },
        distinct: ["customerId"],
      }),
    ]);

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const transactionCount = sales.length;
    const customerCount = customers.length;
    const averageTransaction =
      transactionCount > 0 ? totalSales / transactionCount : 0;

    const period = date.toISOString().split("T")[0];

    // Store metrics
    await Promise.all([
      this.storeMetric(branchId, "DAILY_SALES", period!, totalSales),
      this.storeMetric(
        branchId,
        "DAILY_TRANSACTIONS",
        period!,
        transactionCount,
      ),
      this.storeMetric(branchId, "DAILY_CUSTOMERS", period!, customerCount),
      this.storeMetric(
        branchId,
        "AVERAGE_TRANSACTION",
        period!,
        averageTransaction,
      ),
    ]);
  }

  /**
   * Compute and store weekly metrics
   */
  async computeWeeklyMetrics(branchId: string, weekStart: Date): Promise<void> {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: weekStart,
          lte: weekEnd,
        },
      },
    });

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);

    const year = weekStart.getFullYear();
    const week = this.getWeekNumber(weekStart);
    const period = `${year}-W${week.toString().padStart(2, "0")}`;

    await this.storeMetric(branchId, "WEEKLY_SALES", period, totalSales);
  }

  /**
   * Compute and store monthly metrics
   */
  async computeMonthlyMetrics(branchId: string, month: Date): Promise<void> {
    const startOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    const endOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0);

    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);

    const period = `${month.getFullYear()}-${(month.getMonth() + 1).toString().padStart(2, "0")}`;

    await this.storeMetric(branchId, "MONTHLY_SALES", period, totalSales);
  }

  /**
   * Compute inventory value metric
   */
  async computeInventoryValue(branchId: string): Promise<void> {
    const inventory = await this.prisma.branchInventory.findMany({
      where: {
        branchId,
        isActive: true,
      },
      include: {
        product: true,
      },
    });

    const totalValue = inventory.reduce((sum, inv) => {
      return sum + inv.stock * inv.product.price;
    }, 0);

    const period = new Date().toISOString().split("T")[0];

    await this.storeMetric(branchId, "INVENTORY_VALUE", period!, totalValue);
  }

  /**
   * Store metric snapshot
   */
  private async storeMetric(
    branchId: string,
    metricType: string,
    period: string,
    value: number,
    metadata?: any,
  ): Promise<void> {
    await this.prisma.metricSnapshot.upsert({
      where: {
        branchId_metricType_period: {
          branchId,
          metricType: metricType as any,
          period,
        },
      },
      create: {
        branchId,
        metricType: metricType as any,
        period,
        value,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
      update: {
        value,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
  }

  /**
   * Get metric history
   */
  async getMetricHistory(
    branchId: string,
    metricType: string,
    periods: number = 30,
  ): Promise<MetricSnapshot[]> {
    return this.prisma.metricSnapshot.findMany({
      where: {
        branchId,
        metricType: metricType as any,
      },
      orderBy: {
        period: "desc",
      },
      take: periods,
    });
  }

  /**
   * Get week number
   */
  private getWeekNumber(date: Date): number {
    const d = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
    );
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }
}
```

---

#### ExportService

```typescript
import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";
import { createWriteStream } from "fs";
import { join } from "path";

/**
 * ExportService
 * Handles report export to PDF, Excel, CSV
 */
export class ExportService {
  private readonly exportDir: string;

  constructor(exportDir: string = "./exports") {
    this.exportDir = exportDir;
  }

  /**
   * Export report to PDF
   */
  async exportToPDF(
    report: any,
    reportType: string,
    filename: string,
  ): Promise<string> {
    const filePath = join(this.exportDir, `${filename}.pdf`);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument();
      const stream = createWriteStream(filePath);

      doc.pipe(stream);

      // Header
      doc
        .fontSize(20)
        .text(this.getReportTitle(reportType), { align: "center" });
      doc.moveDown();
      doc
        .fontSize(10)
        .text(`Generated: ${new Date().toLocaleString()}`, { align: "center" });
      doc.moveDown(2);

      // Content based on report type
      this.renderPDFContent(doc, report, reportType);

      doc.end();

      stream.on("finish", () => resolve(filePath));
      stream.on("error", reject);
    });
  }

  /**
   * Export report to Excel
   */
  async exportToExcel(
    report: any,
    reportType: string,
    filename: string,
  ): Promise<string> {
    const filePath = join(this.exportDir, `${filename}.xlsx`);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(this.getReportTitle(reportType));

    // Add content based on report type
    this.renderExcelContent(worksheet, report, reportType);

    await workbook.xlsx.writeFile(filePath);

    return filePath;
  }

  /**
   * Export report to CSV
   */
  async exportToCSV(
    data: any[],
    columns: string[],
    filename: string,
  ): Promise<string> {
    const filePath = join(this.exportDir, `${filename}.csv`);

    const header = columns.join(",");
    const rows = data.map((row) =>
      columns.map((col) => this.escapeCSV(row[col])).join(","),
    );

    const csv = [header, ...rows].join("\n");

    await fs.promises.writeFile(filePath, csv, "utf-8");

    return filePath;
  }

  /**
   * Render PDF content
   */
  private renderPDFContent(doc: any, report: any, reportType: string): void {
    switch (reportType) {
      case "SALES_SUMMARY":
        this.renderSalesSummaryPDF(doc, report);
        break;
      case "INVENTORY_VALUATION":
        this.renderInventoryValuationPDF(doc, report);
        break;
      // Add more report types
      default:
        doc.text(JSON.stringify(report, null, 2));
    }
  }

  /**
   * Render sales summary PDF
   */
  private renderSalesSummaryPDF(doc: any, report: any): void {
    doc.fontSize(14).text("Summary", { underline: true });
    doc.moveDown();
    doc.fontSize(10);
    doc.text(`Total Sales: $${report.summary.totalSales.toFixed(2)}`);
    doc.text(`Net Sales: $${report.summary.netSales.toFixed(2)}`);
    doc.text(`Transactions: ${report.summary.transactionCount}`);
    doc.text(
      `Average Transaction: $${report.summary.averageTransaction.toFixed(2)}`,
    );
    doc.moveDown(2);

    doc.fontSize(14).text("Top Products", { underline: true });
    doc.moveDown();
    doc.fontSize(10);
    report.topProducts.forEach((product: any, index: number) => {
      doc.text(
        `${index + 1}. ${product.productName} - $${product.revenue.toFixed(2)}`,
      );
    });
  }

  /**
   * Render Excel content
   */
  private renderExcelContent(
    worksheet: any,
    report: any,
    reportType: string,
  ): void {
    switch (reportType) {
      case "SALES_DETAIL":
        this.renderSalesDetailExcel(worksheet, report);
        break;
      case "INVENTORY_VALUATION":
        this.renderInventoryValuationExcel(worksheet, report);
        break;
      // Add more report types
    }
  }

  /**
   * Render sales detail Excel
   */
  private renderSalesDetailExcel(worksheet: any, report: any): void {
    // Header
    worksheet.columns = [
      { header: "Receipt #", key: "receiptNumber", width: 20 },
      { header: "Date", key: "date", width: 20 },
      { header: "Cashier", key: "cashier", width: 20 },
      { header: "Customer", key: "customer", width: 20 },
      { header: "Subtotal", key: "subtotal", width: 15 },
      { header: "Discount", key: "discount", width: 15 },
      { header: "Tax", key: "tax", width: 15 },
      { header: "Total", key: "total", width: 15 },
    ];

    // Data
    report.sales.forEach((sale: any) => {
      worksheet.addRow({
        receiptNumber: sale.receiptNumber,
        date: new Date(sale.date).toLocaleString(),
        cashier: sale.cashier,
        customer: sale.customer || "Walk-in",
        subtotal: sale.subtotal,
        discount: sale.discount,
        tax: sale.tax,
        total: sale.total,
      });
    });

    // Formatting
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE0E0E0" },
    };
  }

  /**
   * Get report title
   */
  private getReportTitle(reportType: string): string {
    const titles: Record<string, string> = {
      SALES_SUMMARY: "Sales Summary Report",
      SALES_DETAIL: "Sales Detail Report",
      INVENTORY_VALUATION: "Inventory Valuation Report",
      EXPIRY_REPORT: "Expiry Report",
      PROFIT_LOSS: "Profit & Loss Report",
      TAX_REPORT: "Tax Report",
      CASHIER_PERFORMANCE: "Cashier Performance Report",
    };
    return titles[reportType] || "Report";
  }

  /**
   * Escape CSV value
   */
  private escapeCSV(value: any): string {
    if (value === null || value === undefined) return "";
    const str = String(value);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }
}
```

---

#### ScheduledReportService

```typescript
/**
 * ScheduledReportService
 * Handles scheduled report generation and distribution
 */
export class ScheduledReportService {
  constructor(
    private prisma: PrismaClient,
    private reportService: ReportService,
    private exportService: ExportService,
    private emailService: EmailService,
  ) {}

  /**
   * Create scheduled report
   */
  async createScheduledReport(
    input: CreateScheduledReportInput,
  ): Promise<ScheduledReport> {
    const nextRunAt = this.calculateNextRun(input.schedule);

    return this.prisma.scheduledReport.create({
      data: {
        name: input.name,
        reportType: input.reportType,
        branchId: input.branchId,
        schedule: input.schedule,
        format: input.format,
        recipients: JSON.stringify(input.recipients),
        filters: input.filters ? JSON.stringify(input.filters) : null,
        createdBy: input.createdBy,
        nextRunAt,
      },
    });
  }

  /**
   * Run scheduled report
   */
  async runScheduledReport(scheduledReportId: string): Promise<void> {
    const scheduled = await this.prisma.scheduledReport.findUnique({
      where: { id: scheduledReportId },
    });

    if (!scheduled || !scheduled.isActive) {
      return;
    }

    // Create run record
    const run = await this.prisma.scheduledReportRun.create({
      data: {
        scheduledReportId,
        status: "RUNNING",
        startedAt: new Date(),
      },
    });

    try {
      // Generate report
      const report = await this.generateReport(scheduled);

      // Export to file
      const filePath = await this.exportReport(scheduled, report);

      // Send to recipients
      const recipients = JSON.parse(scheduled.recipients);
      await this.emailService.sendReportEmail(
        recipients,
        scheduled.name,
        filePath,
      );

      // Update run record
      await this.prisma.scheduledReportRun.update({
        where: { id: run.id },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          filePath,
        },
      });

      // Update next run time
      const nextRunAt = this.calculateNextRun(scheduled.schedule);
      await this.prisma.scheduledReport.update({
        where: { id: scheduledReportId },
        data: {
          lastRunAt: new Date(),
          nextRunAt,
        },
      });
    } catch (error) {
      // Update run record with error
      await this.prisma.scheduledReportRun.update({
        where: { id: run.id },
        data: {
          status: "FAILED",
          completedAt: new Date(),
          errorMessage: error.message,
        },
      });

      throw error;
    }
  }

  /**
   * Get due scheduled reports
   */
  async getDueReports(): Promise<ScheduledReport[]> {
    return this.prisma.scheduledReport.findMany({
      where: {
        isActive: true,
        nextRunAt: {
          lte: new Date(),
        },
      },
    });
  }

  /**
   * Generate report based on type
   */
  private async generateReport(scheduled: ScheduledReport): Promise<any> {
    const filters = scheduled.filters ? JSON.parse(scheduled.filters) : {};
    const startDate = filters.startDate
      ? new Date(filters.startDate)
      : new Date();
    const endDate = filters.endDate ? new Date(filters.endDate) : new Date();

    switch (scheduled.reportType) {
      case "SALES_SUMMARY":
        return this.reportService.generateSalesSummary(
          scheduled.branchId!,
          startDate,
          endDate,
          false, // Don't use cache for scheduled reports
        );
      case "INVENTORY_VALUATION":
        return this.reportService.generateInventoryValuation(
          scheduled.branchId!,
          false,
        );
      // Add more report types
      default:
        throw new Error(`Unsupported report type: ${scheduled.reportType}`);
    }
  }

  /**
   * Export report to file
   */
  private async exportReport(
    scheduled: ScheduledReport,
    report: any,
  ): Promise<string> {
    const filename = `${scheduled.name.replace(/\s+/g, "_")}_${Date.now()}`;

    switch (scheduled.format) {
      case "PDF":
        return this.exportService.exportToPDF(
          report,
          scheduled.reportType,
          filename,
        );
      case "EXCEL":
        return this.exportService.exportToExcel(
          report,
          scheduled.reportType,
          filename,
        );
      case "CSV":
        // Convert report to flat array for CSV
        const data = this.flattenReportData(report);
        return this.exportService.exportToCSV(
          data,
          Object.keys(data[0] || {}),
          filename,
        );
      default:
        throw new Error(`Unsupported format: ${scheduled.format}`);
    }
  }

  /**
   * Calculate next run time from cron expression
   */
  private calculateNextRun(cronExpression: string): Date {
    // Simple implementation - use a cron library in production
    // Examples: "0 9 * * *" (daily at 9am), "0 9 * * 1" (weekly Monday 9am)
    const now = new Date();
    const nextRun = new Date(now);
    nextRun.setDate(nextRun.getDate() + 1); // Simplified: next day
    nextRun.setHours(9, 0, 0, 0);
    return nextRun;
  }

  /**
   * Flatten report data for CSV export
   */
  private flattenReportData(report: any): any[] {
    // Implementation depends on report structure
    if (Array.isArray(report.items)) {
      return report.items;
    }
    if (Array.isArray(report.sales)) {
      return report.sales;
    }
    return [report];
  }
}
```

---

## [EXECUTE] - Implementation Plan

### ✨ Top Picks (Confidence-Weighted)

#### 1. Sales Dashboard with Cached Metrics (MUST HAVE)

**Confidence: 90%**

**Why it stands out:** Real-time visibility into business performance, proven caching patterns, straightforward implementation

**Key assumptions:**

- 5-15 minute data lag is acceptable for dashboards
- Metrics are pre-computed daily via background jobs
- Dashboard widgets are configurable per user
- Charts use cached hourly/daily aggregations
- Real-time updates via EventBus for critical metrics

**What would change this:**

- If true real-time (sub-second) updates are required
- If complex drill-down analysis is needed
- If multi-branch aggregation is too slow
- If custom date ranges break caching strategy

**Alternative if <80%:** Start with simple today's metrics, add historical charts later

**Implementation:**

1. Add MetricSnapshot model for pre-computed metrics
2. Implement DashboardService with cached queries
3. Create MetricsService for background aggregation
4. Build dashboard UI with widgets
5. Add chart components (sales, transactions, top products)
6. Implement real-time updates via WebSocket/EventBus
7. Add widget configuration UI

**First PR:** "feat: Add sales dashboard with cached metrics"

---

#### 2. Report Generation with Background Jobs (MUST HAVE)

**Confidence: 85%**

**Why it stands out:** Prevents UI blocking, handles large datasets, enables scheduled reports, proven pattern

**Key assumptions:**

- Reports are generated asynchronously (not on-demand)
- Report cache has 1-hour TTL for frequently accessed reports
- Background jobs run on schedule (cron-like)
- Failed jobs are retried with exponential backoff
- Report files are stored locally (not cloud storage initially)

**What would change this:**

- If on-demand report generation is required
- If report generation takes >5 minutes
- If distributed job processing is needed
- If cloud storage is required for compliance

**Alternative if <80%:** Start with synchronous generation for small datasets, add background jobs later

**Implementation:**

1. Add ReportCache model
2. Implement ReportService with caching
3. Create background job scheduler
4. Add job queue (simple in-memory or Redis)
5. Implement report generation workers
6. Build report viewer UI
7. Add progress indicators
8. Implement cache invalidation strategy

**First PR:** "feat: Add report generation with caching and background jobs"

---

#### 3. Export to PDF/Excel/CSV (SHOULD HAVE)

**Confidence: 80%**

**Why it stands out:** Business requirement, enables offline analysis, regulatory compliance

**Key assumptions:**

- PDF for receipts and formal reports
- Excel for data analysis and manipulation
- CSV for raw data export and integration
- Export files are generated on-demand
- Files are stored temporarily (auto-cleanup after 7 days)

**What would change this:**

- If custom PDF templates are required
- If Excel files need formulas/charts
- If export file size exceeds memory limits
- If streaming export is needed for large datasets

**Alternative if <80%:** Start with CSV only, add PDF/Excel later

**Implementation:**

1. Add ExportService with PDF/Excel/CSV support
2. Integrate pdfkit for PDF generation
3. Integrate ExcelJS for Excel generation
4. Build export UI (format selector, download button)
5. Add export progress tracking
6. Implement file cleanup job
7. Add export history tracking

**First PR:** "feat: Add report export to PDF/Excel/CSV"

---

#### 4. Scheduled Reports with Email Distribution (SHOULD HAVE)

**Confidence: 75%**

**Why it stands out:** Automation reduces manual work, ensures timely reporting, common business need

**Key assumptions:**

- Reports are scheduled using cron expressions
- Email delivery is reliable (SMTP configured)
- Recipients are configured per report
- Failed deliveries are retried
- Report history is maintained for audit

**What would change this:**

- If email delivery is unreliable (need queue)
- If reports must be delivered via other channels (Slack, SMS)
- If report generation is too slow for scheduled runs
- If multi-tenant email configuration is needed

**Alternative if <80%:** Start with manual report generation, add scheduling later

**Implementation:**

1. Add ScheduledReport, ScheduledReportRun models
2. Implement ScheduledReportService
3. Create cron job scheduler
4. Integrate email service (Nodemailer)
5. Build scheduled report configuration UI
6. Add run history and status tracking
7. Implement retry logic for failures

**First PR:** "feat: Add scheduled reports with email distribution"

---

#### 5. Compliance Reports (DEA, PDMP, Audit) (NICE TO HAVE)

**Confidence: 65%**

**Why it stands out:** Regulatory requirement for pharmacy, specific formats, audit trail

**Key assumptions:**

- DEA 222 forms follow standard format
- PDMP reports are state-specific
- Audit logs are comprehensive and immutable
- Reports are generated on-demand (not scheduled)
- Export to PDF for submission

**What would change this:**

- If electronic submission is required (API integration)
- If real-time PDMP queries are needed
- If controlled substance tracking is not implemented
- If multi-state compliance is required

**Alternative if <80%:** Skip compliance reports initially, focus on core sales/inventory reports

**Implementation:**

1. Add compliance report templates
2. Implement DEA 222 form generation
3. Add PDMP query log report
4. Build audit log report with filters
5. Add compliance report UI
6. Implement PDF export with official formatting
7. Add digital signature support (optional)

**First PR:** "feat: Add pharmacy compliance reports"

---

### 📊 Impact Assessment

**Affected Areas:**

- Database: New models (ReportCache, ScheduledReport, MetricSnapshot, DashboardWidget)
- Services: New ReportService, DashboardService, MetricsService, ExportService, ScheduledReportService
- API: New reportRouter, dashboardRouter, metricsRouter
- Background jobs: Report generation, metric aggregation, cache cleanup, scheduled reports
- UI: Dashboard, report viewer, export tools, scheduled report config
- Caching: Redis or in-memory for metrics

**New Extension Points:**

- Custom report types (plugin architecture)
- Custom dashboard widgets
- Custom export formats
- Report templates
- Metric aggregation rules
- Alert thresholds

**Risks & Solutions:**

- **Risk:** Report generation blocks database
  - **Solution:** Use read replicas, run during off-peak hours, limit concurrent jobs
- **Risk:** Cache invalidation complexity
  - **Solution:** Use TTL-based expiration, manual invalidation for critical updates
- **Risk:** Export file storage growth
  - **Solution:** Auto-cleanup after 7 days, compress old files, cloud storage for long-term
- **Risk:** Scheduled reports fail silently
  - **Solution:** Email notifications on failure, retry logic, monitoring dashboard
- **Risk:** Dashboard performance degrades with data growth
  - **Solution:** Pre-compute metrics, use pagination, implement data archival

**Refactoring Needs:**

- Extract common report logic to base class
- Create report template system
- Implement job queue abstraction
- Add monitoring and alerting
- Create report versioning system

---

### ⚡ Next Move

**Phase 1: Core Dashboard (Week 1-2)**

1. Add MetricSnapshot model
2. Implement DashboardService
3. Create MetricsService with daily aggregation
4. Build dashboard UI with today's metrics
5. Add sales chart (hourly)
6. Implement top products widget
7. Add low stock alerts widget

**Phase 2: Report Generation (Week 2-3)**

1. Add ReportCache model
2. Implement ReportService (sales, inventory, financial)
3. Add background job scheduler
4. Build report viewer UI
5. Implement caching strategy
6. Add report filters and date ranges

**Phase 3: Export & Scheduling (Week 3-4)**

1. Implement ExportService (PDF, Excel, CSV)
2. Add ScheduledReport models
3. Implement ScheduledReportService
4. Build export UI
5. Add scheduled report configuration
6. Integrate email service

**Phase 4: Advanced Reports (Week 4-5)**

1. Add expiry reports
2. Implement dead stock analysis
3. Add cashier performance reports
4. Build compliance reports (optional)
5. Add custom report builder (optional)

**First Spike:** "Evaluate caching strategies for dashboard metrics"

- Test Redis vs in-memory caching
- Measure cache hit rates
- Test TTL vs manual invalidation
- Benchmark query performance with/without cache
- Choose optimal strategy

---

## 📝 API Endpoints

### Report Router

```typescript
export const reportRouter = os.router({
  // Sales reports
  generateSalesSummary: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(
      z.object({
        branchId: z.string(),
        startDate: z.string(),
        endDate: z.string(),
        useCache: z.boolean().nullable(),
      }),
    )
    .output(salesSummaryReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateSalesSummary(
        input.branchId,
        new Date(input.startDate),
        new Date(input.endDate),
        input.useCache,
      );
    }),

  generateSalesDetail: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(
      z.object({
        branchId: z.string(),
        startDate: z.string(),
        endDate: z.string(),
        page: z.number().nullable(),
        pageSize: z.number().nullable(),
      }),
    )
    .output(salesDetailReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateSalesDetail(
        input.branchId,
        new Date(input.startDate),
        new Date(input.endDate),
        input.page,
        input.pageSize,
      );
    }),

  // Inventory reports
  generateInventoryValuation: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_INVENTORY))
    .input(z.object({ branchId: z.string(), useCache: z.boolean().nullable() }))
    .output(inventoryValuationReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateInventoryValuation(
        input.branchId,
        input.useCache,
      );
    }),

  generateExpiryReport: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_INVENTORY))
    .input(z.object({ branchId: z.string(), daysAhead: z.number().nullable() }))
    .output(expiryReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateExpiryReport(
        input.branchId,
        input.daysAhead,
      );
    }),

  generateDeadStockReport: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_INVENTORY))
    .input(
      z.object({
        branchId: z.string(),
        daysSinceLastSale: z.number().nullable(),
      }),
    )
    .output(deadStockReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateDeadStockReport(
        input.branchId,
        input.daysSinceLastSale,
      );
    }),

  // Financial reports
  generateProfitLoss: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_FINANCIAL))
    .input(
      z.object({
        branchId: z.string(),
        startDate: z.string(),
        endDate: z.string(),
      }),
    )
    .output(profitLossReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateProfitLossReport(
        input.branchId,
        new Date(input.startDate),
        new Date(input.endDate),
      );
    }),

  generateTaxReport: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_FINANCIAL))
    .input(
      z.object({
        branchId: z.string(),
        startDate: z.string(),
        endDate: z.string(),
      }),
    )
    .output(taxReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateTaxReport(
        input.branchId,
        new Date(input.startDate),
        new Date(input.endDate),
      );
    }),

  // Performance reports
  generateCashierPerformance: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(
      z.object({
        branchId: z.string(),
        startDate: z.string(),
        endDate: z.string(),
      }),
    )
    .output(cashierPerformanceReportSchema)
    .handler(async ({ input }) => {
      return reportService.generateCashierPerformance(
        input.branchId,
        new Date(input.startDate),
        new Date(input.endDate),
      );
    }),

  // Export
  exportReport: os
    .use(authMiddleware)
    .input(
      z.object({
        reportType: z.string(),
        reportData: z.any(),
        format: z.enum(["PDF", "EXCEL", "CSV"]),
        filename: z.string(),
      }),
    )
    .output(z.object({ filePath: z.string() }))
    .handler(async ({ input }) => {
      let filePath: string;
      switch (input.format) {
        case "PDF":
          filePath = await exportService.exportToPDF(
            input.reportData,
            input.reportType,
            input.filename,
          );
          break;
        case "EXCEL":
          filePath = await exportService.exportToExcel(
            input.reportData,
            input.reportType,
            input.filename,
          );
          break;
        case "CSV":
          filePath = await exportService.exportToCSV(
            input.reportData,
            Object.keys(input.reportData[0] || {}),
            input.filename,
          );
          break;
      }
      return { filePath };
    }),
});
```

---

### Dashboard Router

```typescript
export const dashboardRouter = os.router({
  // Today's metrics
  getTodayMetrics: os
    .use(authMiddleware)
    .input(z.object({ branchId: z.string() }))
    .output(todayMetricsSchema)
    .handler(async ({ input }) => {
      return dashboardService.getTodayMetrics(input.branchId);
    }),

  // Sales chart data
  getSalesChartData: os
    .use(authMiddleware)
    .input(z.object({ branchId: z.string() }))
    .output(chartDataSchema)
    .handler(async ({ input }) => {
      return dashboardService.getSalesChartData(input.branchId);
    }),

  // Top products
  getTopProducts: os
    .use(authMiddleware)
    .input(z.object({ branchId: z.string(), days: z.number().nullable() }))
    .output(z.array(topProductSchema))
    .handler(async ({ input }) => {
      return dashboardService.getTopProducts(input.branchId, input.days);
    }),

  // Low stock alerts
  getLowStockAlerts: os
    .use(authMiddleware)
    .input(z.object({ branchId: z.string() }))
    .output(z.array(lowStockAlertSchema))
    .handler(async ({ input }) => {
      return dashboardService.getLowStockAlerts(input.branchId);
    }),

  // Expiring soon
  getExpiringSoon: os
    .use(authMiddleware)
    .input(z.object({ branchId: z.string(), days: z.number().nullable() }))
    .output(z.array(expiringItemSchema))
    .handler(async ({ input }) => {
      return dashboardService.getExpiringSoon(input.branchId, input.days);
    }),

  // Widget configuration
  getUserWidgets: os
    .use(authMiddleware)
    .output(z.array(dashboardWidgetSchema))
    .handler(async ({ context }) => {
      return prisma.dashboardWidget.findMany({
        where: { userId: context.user.id },
        orderBy: { position: "asc" },
      });
    }),

  updateWidgetConfig: os
    .use(authMiddleware)
    .input(
      z.object({
        widgetId: z.string(),
        config: z.any(),
        position: z.number().nullable(),
        isVisible: z.boolean().nullable(),
      }),
    )
    .output(dashboardWidgetSchema)
    .handler(async ({ input }) => {
      return prisma.dashboardWidget.update({
        where: { id: input.widgetId },
        data: {
          config: JSON.stringify(input.config),
          position: input.position,
          isVisible: input.isVisible,
        },
      });
    }),
});
```

### Metrics Router

```typescript
export const metricsRouter = os.router({
  // Get metric history
  getMetricHistory: os
    .use(authMiddleware)
    .input(
      z.object({
        branchId: z.string(),
        metricType: z.string(),
        periods: z.number().nullable(),
      }),
    )
    .output(z.array(metricSnapshotSchema))
    .handler(async ({ input }) => {
      return metricsService.getMetricHistory(
        input.branchId,
        input.metricType,
        input.periods,
      );
    }),

  // Compute metrics manually (admin only)
  computeDailyMetrics: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SETTINGS_UPDATE))
    .input(z.object({ branchId: z.string(), date: z.string() }))
    .handler(async ({ input }) => {
      await metricsService.computeDailyMetrics(
        input.branchId,
        new Date(input.date),
      );
      return { success: true };
    }),

  computeInventoryValue: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SETTINGS_UPDATE))
    .input(z.object({ branchId: z.string() }))
    .handler(async ({ input }) => {
      await metricsService.computeInventoryValue(input.branchId);
      return { success: true };
    }),
});
```

### Scheduled Report Router

```typescript
export const scheduledReportRouter = os.router({
  // Create scheduled report
  createScheduledReport: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(createScheduledReportSchema)
    .output(scheduledReportSchema)
    .handler(async ({ input, context }) => {
      return scheduledReportService.createScheduledReport({
        ...input,
        createdBy: context.user.id,
      });
    }),

  // Get scheduled reports
  getScheduledReports: os
    .use(authMiddleware)
    .input(z.object({ branchId: z.string().nullable() }))
    .output(z.array(scheduledReportSchema))
    .handler(async ({ input }) => {
      return prisma.scheduledReport.findMany({
        where: {
          branchId: input.branchId,
        },
        orderBy: {
          nextRunAt: "asc",
        },
      });
    }),

  // Update scheduled report
  updateScheduledReport: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(updateScheduledReportSchema)
    .output(scheduledReportSchema)
    .handler(async ({ input }) => {
      return prisma.scheduledReport.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  // Delete scheduled report
  deleteScheduledReport: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(z.object({ id: z.string() }))
    .handler(async ({ input }) => {
      await prisma.scheduledReport.delete({
        where: { id: input.id },
      });
      return { success: true };
    }),

  // Get run history
  getRunHistory: os
    .use(authMiddleware)
    .input(z.object({ scheduledReportId: z.string() }))
    .output(z.array(scheduledReportRunSchema))
    .handler(async ({ input }) => {
      return prisma.scheduledReportRun.findMany({
        where: {
          scheduledReportId: input.scheduledReportId,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 50,
      });
    }),

  // Run report manually
  runReportNow: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(z.object({ scheduledReportId: z.string() }))
    .handler(async ({ input }) => {
      // Queue job for background processing
      await scheduledReportService.runScheduledReport(input.scheduledReportId);
      return { success: true, message: "Report generation started" };
    }),
});
```

---

## 🧪 Testing Strategy

### Unit Tests

- Report calculation logic (totals, averages, percentages)
- Metric aggregation functions
- Cache key generation
- Export formatting (PDF, Excel, CSV)
- Cron expression parsing
- Date range calculations

### Integration Tests

- Report generation with real data
- Cache hit/miss scenarios
- Background job execution
- Email delivery
- Export file generation
- Scheduled report runs

### Performance Tests

- Report generation time (target: <30 seconds for large datasets)
- Dashboard load time (target: <2 seconds)
- Cache effectiveness (target: >80% hit rate)
- Concurrent report generation (target: 5 simultaneous reports)
- Export file size limits (target: <50MB)

### E2E Tests

- Generate report → view → export flow
- Dashboard widget interaction
- Scheduled report creation → execution → email delivery
- Report filtering and date range selection
- Cache invalidation on data changes

---

## 📚 Documentation Needs

1. **User Guide:** How to view reports, export data, configure dashboard
2. **Manager Guide:** Scheduled reports, performance analysis, financial reports
3. **Admin Guide:** Report configuration, cache management, background jobs
4. **API Documentation:** Report endpoints, schemas, filters
5. **Report Catalog:** Available reports, descriptions, use cases

---

## ✅ Success Metrics

- Dashboard load time (target: <2 seconds)
- Report generation time (target: <30 seconds for 90% of reports)
- Cache hit rate (target: >80%)
- Scheduled report success rate (target: >95%)
- Export success rate (target: >98%)
- User adoption (target: >70% of managers use reports weekly)
- Report accuracy (target: 100% match with raw data)

---

## 🔮 Future Enhancements

1. **Custom Report Builder:** Drag-and-drop report designer
2. **Advanced Analytics:** Predictive analytics, trend analysis, forecasting
3. **Real-Time Dashboards:** WebSocket updates, live charts
4. **Mobile Reports:** Responsive design, mobile-optimized charts
5. **Report Sharing:** Share reports via link, embed in external systems
6. **Data Warehouse:** Separate analytics database, OLAP cubes
7. **Machine Learning:** Anomaly detection, demand forecasting, churn prediction
8. **Interactive Dashboards:** Drill-down, filters, custom date ranges
9. **Report Templates:** Pre-built templates for common use cases
10. **API for External BI Tools:** Connect Tableau, Power BI, Looker

---

## 🎨 UI Components

### Dashboard Layout

```
┌─────────────────────────────────────────────────────────────┐
│ Dashboard                                    [Date Selector] │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Today's  │  │  Trans-  │  │ Average  │  │ Customers│   │
│  │  Sales   │  │  actions │  │   Sale   │  │          │   │
│  │ $12,450  │  │   156    │  │  $79.81  │  │    89    │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Sales Chart (Hourly)                                 │   │
│  │ [Line chart showing sales by hour]                   │   │
│  │                                                       │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────┐  ┌──────────────────────────┐   │
│  │ Top Products         │  │ Low Stock Alerts         │   │
│  │ 1. Product A - $450  │  │ • Product X (5 left)     │   │
│  │ 2. Product B - $380  │  │ • Product Y (2 left)     │   │
│  │ 3. Product C - $320  │  │ • Product Z (0 left)     │   │
│  └──────────────────────┘  └──────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Report Viewer

```
┌─────────────────────────────────────────────────────────────┐
│ Sales Summary Report                    [Export ▼] [Print]  │
├─────────────────────────────────────────────────────────────┤
│ Period: March 1-15, 2026                                     │
│                                                               │
│ Summary                                                       │
│ ├─ Total Sales: $45,230.50                                  │
│ ├─ Net Sales: $43,890.25                                    │
│ ├─ Transactions: 567                                         │
│ └─ Average Transaction: $77.41                              │
│                                                               │
│ Top Products                                                  │
│ ┌────────────────────────────────────────────────────────┐ │
│ │ Product Name          Quantity    Revenue    % of Total│ │
│ │ Amoxicillin 500mg        245      $3,185.50    7.0%   │ │
│ │ Ibuprofen 200mg          189      $2,456.10    5.4%   │ │
│ │ ...                                                     │ │
│ └────────────────────────────────────────────────────────┘ │
│                                                               │
│ [View Details] [Schedule Report] [Share]                     │
└─────────────────────────────────────────────────────────────┘
```

---

_Document created: 2026-03-16_
_Last updated: 2026-03-16_
_Status: Design Complete - Ready for Implementation_
