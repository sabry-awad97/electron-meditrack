import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MonoText } from "@/components/primitives";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCustomers } from "@meditrack/hooks";
import { useHotkey } from "@tanstack/react-hotkeys";
import type { Customer } from "@meditrack/schema";

interface CustomerSelectorProps {
  selectedCustomer: Customer | null;
  onSelectCustomer: (customer: Customer | null) => void;
}

export function CustomerSelector({
  selectedCustomer,
  onSelectCustomer,
}: CustomerSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch customers with search query
  const { data: customers = [], isLoading } = useCustomers(
    searchQuery ? { query: searchQuery } : undefined,
  );

  // Hotkey to open customer selector (Mod+Shift+C)
  useHotkey(
    "Mod+Shift+C",
    () => {
      setIsOpen(true);
    },
    {
      enabled: !isOpen,
    },
  );

  // Close on Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  const handleSelectCustomer = (customer: Customer) => {
    onSelectCustomer(customer);
    setIsOpen(false);
    setSearchQuery("");
  };

  const handleClearCustomer = () => {
    onSelectCustomer(null);
  };

  return (
    <div className="relative">
      {/* Selected Customer Display */}
      {selectedCustomer ? (
        <Card className="bg-[#0d1014] border-border p-3">
          <div className="flex items-center justify-between mb-2">
            <MonoText
              size="xs"
              color="muted"
              uppercase
              className="text-[8px] tracking-[2.5px]"
            >
              Customer
            </MonoText>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearCustomer}
              className="h-5 px-2 text-[9px] text-muted-foreground hover:text-red-500"
            >
              × Clear
            </Button>
          </div>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center">
                  <span className="text-green-500 text-sm font-bold">
                    {selectedCustomer.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <div className="font-medium text-[11px]">
                    {selectedCustomer.name}
                  </div>
                  <MonoText size="xs" color="muted" className="text-[9px]">
                    ID: {selectedCustomer.id}
                  </MonoText>
                </div>
              </div>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-muted-foreground">💳</span>
                  <MonoText size="xs" className="text-[9px]">
                    ${selectedCustomer.totalPurchases}
                  </MonoText>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-muted-foreground">⭐</span>
                  <MonoText size="xs" className="text-[9px] text-green-500">
                    {selectedCustomer.loyaltyPoints} pts
                  </MonoText>
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(true)}
              className="h-7 px-2 text-[9px] text-green-500 hover:text-green-400"
            >
              Change
            </Button>
          </div>
        </Card>
      ) : (
        <Button
          variant="outline"
          onClick={() => setIsOpen(true)}
          className="w-full h-auto py-3 px-3 bg-[#0d1014] border-border border-dashed hover:border-green-500 hover:bg-[rgba(0,229,160,0.05)] flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-muted-foreground/10 flex items-center justify-center">
              <span className="text-muted-foreground text-sm">👤</span>
            </div>
            <div className="text-left">
              <div className="font-mono text-[10px] text-muted-foreground">
                No customer selected
              </div>
              <div className="font-mono text-[9px] text-muted-foreground/60">
                Click to select or search
              </div>
            </div>
          </div>
          <span className="text-green-500 text-[10px]">⌘⇧C</span>
        </Button>
      )}

      {/* Customer Selector Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-[#0d1014] border border-border rounded-lg shadow-2xl flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Header */}
            <div className="p-4 border-b border-border">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🔍</span>
                <MonoText
                  size="xs"
                  uppercase
                  className="text-[10px] tracking-[2px]"
                >
                  Select Customer
                </MonoText>
              </div>
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, ID, phone, or email..."
                className="bg-card border-border font-mono text-[11px] focus-visible:ring-green-500"
                autoFocus
              />
            </div>

            {/* Customer List */}
            <ScrollArea className="flex-1 min-h-0 p-2">
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-2 border-[rgba(0,229,160,0.1)] border-t-[#00e5a0] rounded-full animate-spin mx-auto mb-2" />
                  <MonoText size="xs" color="muted" className="text-[10px]">
                    Loading customers...
                  </MonoText>
                </div>
              ) : customers.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">🔍</div>
                  <MonoText size="xs" color="muted" className="text-[10px]">
                    No customers found
                  </MonoText>
                </div>
              ) : (
                <div className="space-y-1">
                  {customers.map((customer) => (
                    <button
                      key={customer.id}
                      onClick={() => handleSelectCustomer(customer)}
                      className="w-full p-3 rounded bg-card hover:bg-[rgba(0,229,160,0.05)] border border-transparent hover:border-green-500 transition-all text-left group"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                            <span className="text-green-500 font-bold">
                              {customer.name.charAt(0)}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="font-medium text-[11px]">
                                {customer.name}
                              </div>
                              <MonoText
                                size="xs"
                                color="muted"
                                className="text-[9px]"
                              >
                                {customer.id}
                              </MonoText>
                            </div>
                            <div className="flex items-center gap-3 mb-1">
                              <MonoText
                                size="xs"
                                color="muted"
                                className="text-[9px]"
                              >
                                📞{" "}
                                {customer.phoneNumbers?.find((p) => p.isPrimary)
                                  ?.number ||
                                  customer.phoneNumbers?.[0]?.number ||
                                  "—"}
                              </MonoText>
                              <MonoText
                                size="xs"
                                color="muted"
                                className="text-[9px]"
                              >
                                ✉️ {customer.email}
                              </MonoText>
                            </div>
                            <div className="flex items-center gap-3">
                              <MonoText
                                size="xs"
                                color="muted"
                                className="text-[9px]"
                              >
                                🕒 Last visit:{" "}
                                {customer.lastVisit
                                  ? customer.lastVisit.toLocaleDateString()
                                  : "Never"}
                              </MonoText>
                              <MonoText
                                size="xs"
                                color="muted"
                                className="text-[9px]"
                              >
                                💳 ${customer.totalPurchases}
                              </MonoText>
                              <MonoText
                                size="xs"
                                className="text-[9px] text-green-500"
                              >
                                ⭐ {customer.loyaltyPoints} pts
                              </MonoText>
                            </div>
                          </div>
                        </div>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-green-500 text-[10px]">→</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Footer */}
            <div className="p-3 border-t border-border flex items-center justify-between">
              <MonoText size="xs" color="muted" className="text-[9px]">
                {isLoading
                  ? "Loading..."
                  : `${customers.length} customer${customers.length !== 1 ? "s" : ""} found`}
              </MonoText>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className="h-7 px-3 text-[9px]"
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  className="h-7 px-3 text-[9px] bg-green-600 text-black hover:bg-[#00ffb3]"
                >
                  + New Customer
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
