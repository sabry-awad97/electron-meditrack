import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { FieldTag, MonoText } from "@/components/primitives";
import {
  Page,
  AppSidebar,
  MainNavigation,
  ToolsNavigation,
  PageHeader,
  PageHeaderAction,
  StatsPanel,
  MiniChart,
  ActivityLog,
  StatusBar,
} from "@/components/layout";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/_app/dashboard")({
  component: HomeComponent,
});

function HomeComponent() {
  useEffect(() => {
    // Build mini chart bars for daily prescriptions
    const chart = document.getElementById("chart");
    if (chart) {
      const vals = [
        45, 52, 48, 41, 55, 38, 49, 51, 47, 53, 46, 42, 50, 54, 39, 52, 48, 46,
      ];
      vals.forEach((v, i) => {
        const bar = document.createElement("div");
        bar.className = `flex-1 bg-[var(--surface2)] rounded-t-sm transition-colors duration-200 min-h-[4px] hover:bg-[var(--accent-green)] ${i === vals.length - 1 ? `bg-[rgba(0,229,160,0.4)]` : ``}`;
        bar.style.height = (v / 55) * 100 + "%";
        chart.appendChild(bar);
      });
    }
  }, []);

  return (
    <Page
      title="PharmaCare — Pharmacy Management System"
      subtitle="2 alerts pending"
      statusBar={
        <StatusBar>
          <StatusBar.Left>
            <StatusBar.Item icon="💊" label="Prescriptions" />
            <StatusBar.Item
              icon="✓"
              label="Verified"
              value={127}
              color="green"
            />
            <StatusBar.Item
              icon="⏳"
              label="Pending"
              value={18}
              color="orange"
            />
          </StatusBar.Left>
          <StatusBar.Right>
            <StatusBar.Item icon="👥" label="Patients" value={342} />
            <StatusBar.Item icon="🔔" label="Alerts" value={2} color="red" />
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
          title="Prescription Management · Active Queue"
          actions={
            <>
              <PageHeaderAction variant="outline">Search</PageHeaderAction>
              <PageHeaderAction variant="default">+ New Rx</PageHeaderAction>
            </>
          }
        />

        <div className="flex gap-1.5 mb-4">
          <Input
            className="flex-1 bg-[#0d1014] border-border font-mono text-[10px] focus-visible:ring-green-500 h-8"
            placeholder="Search by patient name, prescription ID, or drug name..."
            defaultValue=""
          />
          <Button
            variant="outline"
            size="sm"
            className="font-mono text-[10px] tracking-[0.5px] uppercase h-8 px-3"
          >
            Filter
          </Button>
        </div>

        <Card className="bg-[#0d1014] border-border mb-3">
          <CardHeader className="pb-2 pt-3 px-3">
            <div className="flex justify-between items-center">
              <CardTitle className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground font-normal">
                Current Prescription
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="font-mono text-[9px] tracking-[0.5px] uppercase h-6 px-2"
              >
                Edit
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 px-3 pb-3">
            <div className="grid grid-cols-[110px_1fr_auto] gap-2 items-center">
              <FieldTag color="purple" className="text-[10px] px-2 py-1">
                patient
              </FieldTag>
              <MonoText size="xs" color="primary">
                Sarah Johnson · ID: PT-2847
              </MonoText>
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0.5 text-sm text-muted-foreground hover:text-green-500"
              >
                👁
              </Button>
            </div>
            <div className="grid grid-cols-[110px_1fr_auto] gap-2 items-center">
              <FieldTag color="green" className="text-[10px] px-2 py-1">
                medication
              </FieldTag>
              <MonoText size="xs" color="primary">
                Amoxicillin 500mg · 30 capsules
              </MonoText>
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0.5 text-sm text-muted-foreground hover:text-green-500"
              >
                ℹ
              </Button>
            </div>
            <div className="grid grid-cols-[110px_1fr_auto] gap-2 items-center">
              <FieldTag color="orange" className="text-[10px] px-2 py-1">
                dosage
              </FieldTag>
              <MonoText size="xs" color="primary">
                1 capsule every 8 hours
              </MonoText>
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0.5 text-sm text-muted-foreground hover:text-red-500"
              >
                ×
              </Button>
            </div>
            <div className="grid grid-cols-[110px_1fr_auto] gap-2 items-center">
              <FieldTag color="yellow" className="text-[10px] px-2 py-1">
                prescriber
              </FieldTag>
              <MonoText size="xs" color="primary">
                Dr. Michael Chen · NPI: 1234567890
              </MonoText>
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0.5 text-sm text-muted-foreground hover:text-green-500"
              >
                ✓
              </Button>
            </div>
          </CardContent>
        </Card>

        <ActivityLog
          entries={[
            {
              time: "14:22:01",
              type: "success",
              message: "Prescription RX-8472 verified — ready for fulfillment",
            },
            {
              time: "14:22:03",
              type: "info",
              message: "Insurance claim submitted — awaiting approval",
            },
            {
              time: "14:22:06",
              type: "success",
              message: "Stock check passed — Amoxicillin 500mg available",
            },
            {
              time: "14:22:08",
              type: "warning",
              message: "Drug interaction check — no conflicts detected",
            },
            {
              time: "14:22:10",
              type: "success",
              message: "Label printed — prescription ready for pickup",
            },
          ]}
        />
      </Page.Content>

      <Page.Right>
        <StatsPanel
          title="Today's Statistics"
          stats={[
            { value: 127, label: "Filled Rx", color: "green" },
            { value: 18, label: "Pending", color: "orange" },
            { value: 5, label: "Low Stock", color: "purple" },
            { value: "4.2m", label: "Avg Time" },
          ]}
        />

        <MiniChart id="chart" title="Prescriptions / Hour" />

        <div className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground mb-2">
          Quick Actions
        </div>
        <div className="flex flex-col gap-1">
          <Button
            variant="outline"
            className="justify-start font-mono text-[10px] h-auto py-1.5 bg-card border-border text-muted-foreground hover:border-green-500 hover:text-foreground"
          >
            📋 Print Queue
          </Button>
          <Button
            variant="outline"
            className="justify-start font-mono text-[10px] h-auto py-1.5 bg-card border-border text-muted-foreground hover:border-green-500 hover:text-foreground"
          >
            📊 Daily Report
          </Button>
          <Button
            variant="outline"
            className="justify-start font-mono text-[10px] h-auto py-1.5 bg-card border-border text-muted-foreground hover:border-green-500 hover:text-foreground"
          >
            🔔 Refill Alerts
          </Button>
          <Button
            variant="outline"
            className="justify-start font-mono text-[10px] h-auto py-1.5 bg-card border-border text-muted-foreground hover:border-green-500 hover:text-foreground"
          >
            💳 Insurance Claims
          </Button>
        </div>
      </Page.Right>
    </Page>
  );
}
