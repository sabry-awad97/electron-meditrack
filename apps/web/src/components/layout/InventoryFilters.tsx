import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/primitives";

interface FilterOption {
  id: string;
  icon: string;
  label: string;
  count: number;
  activeColor: string;
}

interface InventoryFiltersProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  filters: FilterOption[];
}

export function InventoryFilters({
  activeFilter,
  onFilterChange,
  filters,
}: InventoryFiltersProps) {
  const getStatusForFilter = (id: string) => {
    if (id === "all") return "completed";
    if (id === "low") return "idle";
    return "error";
  };

  return (
    <>
      {filters.map((filter) => (
        <Button
          key={filter.id}
          variant="ghost"
          onClick={() => onFilterChange(filter.id)}
          className={`w-full justify-start gap-2 px-2 py-1.5 h-auto font-mono text-[10px] ${
            activeFilter === filter.id
              ? filter.activeColor
              : "text-muted-foreground"
          }`}
        >
          <span className="text-xs">{filter.icon}</span> {filter.label}
          <StatusBadge
            status={getStatusForFilter(filter.id)}
            className="ml-auto text-[8px] px-1 py-0"
          >
            {filter.count}
          </StatusBadge>
        </Button>
      ))}
    </>
  );
}

interface CategoryListProps {
  categories: string[];
}

export function CategoryList({ categories }: CategoryListProps) {
  return (
    <>
      {categories.map((category, i) => (
        <Button
          key={i}
          variant="ghost"
          className="w-full justify-start gap-2 px-2 py-1.5 h-auto font-mono text-[10px] text-muted-foreground hover:text-foreground"
        >
          <span className="text-xs">⬡</span> {category}
        </Button>
      ))}
    </>
  );
}
