import { createFileRoute } from "@tanstack/react-router";
import {
  Page,
  AppSidebar,
  MainNavigation,
  ToolsNavigation,
  PageHeader,
  PageHeaderAction,
  StatusBar,
} from "@/components/layout";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import { AuditLogTable } from "@/components/audit/AuditLogTable";
import { AuditLogFilters } from "@/components/audit/AuditLogFilters";
import { AuditLogExport } from "@/components/audit/AuditLogExport";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import type { AuditLogFilters as Filters } from "@meditrack/schema";

/**
 * Audit Log Route
 *
 * View and export audit logs for compliance and security monitoring.
 * Follows WebHarvest design system with established Page layout pattern.
 */

export const Route = createFileRoute("/_app/audit/")({
  component: AuditLogPage,
});

function AuditLogPage() {
  const [filters, setFilters] = useState<Filters>({
    userId: null,
    action: null,
    resource: null,
    startDate: null,
    endDate: null,
    success: null,
  });

  const [showExport, setShowExport] = useState(false);

  return (
    <Page
      title="PharmaCare — Audit Logs"
      subtitle="Compliance & Security Monitoring"
      statusBar={
        <StatusBar>
          <StatusBar.Left>
            <StatusBar.Item icon="📋" label="Audit Logs" />
            <StatusBar.Item icon="🔍" label="Filtered" color="green" />
          </StatusBar.Left>
          <StatusBar.Right>
            <StatusBar.Item icon="🔒" label="Immutable" color="green" />
            <StatusBar.Item icon="📅" label="2+ Years Retention" />
            <StatusBar.Item icon="⚡" label="System" color="green" />
          </StatusBar.Right>
        </StatusBar>
      }
    >
      <Page.Left>
        <AppSidebar
          sections={[
            {
              title: "Modules",
              items: <MainNavigation />,
            },
            {
              title: "Tools",
              items: <ToolsNavigation />,
            },
          ]}
          footer={<ProfileDropdown />}
        />
      </Page.Left>

      <Page.Content>
        <PageHeader
          title="Audit Trail"
          subtitle="View and export system activity logs"
          actions={
            <>
              <PageHeaderAction
                variant="outline"
                onClick={() => setShowExport(true)}
              >
                Export Logs
              </PageHeaderAction>
              <PageHeaderAction variant="default">
                Compliance Report
              </PageHeaderAction>
            </>
          }
        />

        {/* Filters */}
        <Card className="bg-card border-border mb-6">
          <AuditLogFilters filters={filters} onFiltersChange={setFilters} />
        </Card>

        {/* Audit Log Table */}
        <AuditLogTable filters={filters} />

        {/* Export Dialog */}
        {showExport && (
          <AuditLogExport
            isOpen={showExport}
            onClose={() => setShowExport(false)}
          />
        )}
      </Page.Content>
    </Page>
  );
}
