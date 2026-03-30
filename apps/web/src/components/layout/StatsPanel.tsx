import { type ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MonoText } from "@/components/primitives";
import { cva, type VariantProps } from "class-variance-authority";

const statCardVariants = cva("text-lg font-bold tracking-tight mb-0.5", {
  variants: {
    color: {
      default: "",
      green: "text-green-500",
      orange: "text-orange-500",
      purple: "text-purple-500",
      red: "text-red-500",
      yellow: "text-yellow-500",
    },
  },
  defaultVariants: {
    color: "default",
  },
});

interface StatsPanelProps {
  title: string;
  stats: StatItem[];
  children?: ReactNode;
}

interface StatItem extends VariantProps<typeof statCardVariants> {
  value: string | number;
  label: string;
}

export function StatsPanel({ title, stats, children }: StatsPanelProps) {
  return (
    <>
      <div className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground mb-3">
        {title}
      </div>
      <div className="grid grid-cols-2 gap-1.5 mb-4">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>
      {children}
    </>
  );
}

function StatCard({ value, label, color }: StatItem) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-2">
        <div className={statCardVariants({ color })}>{value}</div>
        <MonoText size="xs" color="muted" uppercase className="text-[8px]">
          {label}
        </MonoText>
      </CardContent>
    </Card>
  );
}

interface ChartProps {
  id: string;
  title: string;
  height?: string;
}

export function MiniChart({ id, title, height = "h-[40px]" }: ChartProps) {
  return (
    <>
      <div className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground mb-2">
        {title}
      </div>
      <div className={`flex items-end gap-[2px] ${height} mb-4`} id={id}></div>
    </>
  );
}
