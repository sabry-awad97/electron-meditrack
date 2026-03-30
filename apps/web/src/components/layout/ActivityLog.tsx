import { Card, CardContent } from "@/components/ui/card";

interface LogEntry {
  time: string;
  type: "success" | "info" | "warning" | "error";
  message: string;
}

interface ActivityLogProps {
  entries: LogEntry[];
}

export function ActivityLog({ entries }: ActivityLogProps) {
  const iconMap = {
    success: { icon: "✓", color: "text-green-500" },
    info: { icon: "i", color: "text-purple-500" },
    warning: { icon: "!", color: "text-yellow-500" },
    error: { icon: "×", color: "text-red-500" },
  };

  return (
    <Card className="bg-[#080a0c] border-none">
      <CardContent className="p-2.5 font-mono text-[10px] leading-[1.7] space-y-0">
        {entries.map((entry, index) => {
          const { icon, color } = iconMap[entry.type];
          return (
            <div key={index} className="flex gap-2">
              <span className="text-muted-foreground">{entry.time}</span>
              <span className={color}>{icon}</span>
              <span className="text-muted-foreground">{entry.message}</span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
