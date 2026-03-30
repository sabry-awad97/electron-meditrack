import { cn } from "@/lib/utils";
import { usePOSStore } from "@/stores/usePOSStore";
import { Dock, DockIcon } from "@/components/ui/dock";

interface POSDockProps {
  onSearchClick: () => void;
  onCustomerClick: () => void;
  onPaymentClick: () => void;
  onHoldClick: () => void;
  onViewHoldsClick: () => void;
  onReceiptClick: () => void;
  onCompleteClick: () => void;
  onClearClick: () => void;
  remainingBalance: number;
}

export function POSDock({
  onSearchClick,
  onCustomerClick,
  onPaymentClick,
  onHoldClick,
  onViewHoldsClick,
  onReceiptClick,
  onCompleteClick,
  onClearClick,
  remainingBalance,
}: POSDockProps) {
  const cartItems = usePOSStore((state) => state.cartItems);

  const dockActions = [
    {
      icon: "🔍",
      label: "Search",
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      onClick: onSearchClick,
      disabled: false,
      tooltip: "Search Product (F1)",
    },
    {
      icon: "👥",
      label: "Customer",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      onClick: onCustomerClick,
      disabled: false,
      tooltip: "Select Customer (Mod+Shift+C)",
    },
    {
      icon: "💳",
      label: "Payment",
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      onClick: onPaymentClick,
      disabled: cartItems.length === 0 || remainingBalance <= 0,
      tooltip: "Add Payment",
    },
    {
      icon: "⏸️",
      label: "Hold",
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      onClick: onHoldClick,
      disabled: cartItems.length === 0,
      tooltip: "Hold Transaction",
    },
    {
      icon: "📋",
      label: "Holds",
      color: "text-cyan-500",
      bgColor: "bg-cyan-500/10",
      onClick: onViewHoldsClick,
      disabled: false,
      tooltip: "View Held Transactions",
    },
    {
      icon: "🧾",
      label: "Receipt",
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
      onClick: onReceiptClick,
      disabled: cartItems.length === 0,
      tooltip: "Print Receipt (Mod+P)",
    },
    {
      icon: "✓",
      label: "Complete",
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      onClick: onCompleteClick,
      disabled: cartItems.length === 0 || remainingBalance > 0,
      tooltip: "Complete Transaction (Mod+Enter)",
    },
    {
      icon: "🗑️",
      label: "Clear",
      color: "text-red-500",
      bgColor: "bg-red-500/10",
      onClick: onClearClick,
      disabled: cartItems.length === 0,
      tooltip: "Clear Cart (Mod+Shift+X)",
    },
  ];

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
      <Dock
        direction="bottom"
        className="bg-[#0d1014]/95 border-border shadow-2xl"
      >
        {dockActions.map((action) => (
          <DockIcon
            key={action.label}
            size={40}
            magnification={100}
            distance={140}
            className={cn(
              action.bgColor,
              action.color,
              "transition-all duration-200",
              action.disabled
                ? "opacity-30 cursor-not-allowed"
                : "hover:scale-110 cursor-pointer",
            )}
            aria-label={action.tooltip}
            onClick={() => {
              if (!action.disabled) {
                action.onClick();
              }
            }}
          >
            <span className="text-4xl select-none">{action.icon}</span>
          </DockIcon>
        ))}
      </Dock>
    </div>
  );
}
