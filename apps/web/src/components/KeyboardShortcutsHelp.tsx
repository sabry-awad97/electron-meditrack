import { useState } from "react";
import { useHotkey, formatForDisplay } from "@tanstack/react-hotkeys";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MonoText } from "@/components/primitives";
import { Button } from "@/components/ui/button";

interface Shortcut {
  key: string;
  description: string;
  category: string;
}

const shortcuts: Shortcut[] = [
  // Navigation
  { key: "Mod+1", description: "Go to Prescriptions", category: "Navigation" },
  { key: "Mod+2", description: "Go to Point of Sale", category: "Navigation" },
  { key: "Mod+3", description: "Go to Inventory", category: "Navigation" },

  // Search & Selection
  { key: "F1", description: "Open product search", category: "Search" },
  {
    key: "Mod+Shift+C",
    description: "Open customer selector",
    category: "Search",
  },
  { key: "Escape", description: "Close modal/dialog", category: "Search" },

  // POS Actions
  {
    key: "Mod+Enter",
    description: "Complete transaction",
    category: "Point of Sale",
  },
  { key: "Mod+Shift+X", description: "Clear cart", category: "Point of Sale" },
  { key: "Mod+P", description: "Print receipt", category: "Point of Sale" },
  {
    key: "Insert",
    description: "Add new item to cart (scan mode)",
    category: "Point of Sale",
  },

  // General
  { key: "Mod+/", description: "Show keyboard shortcuts", category: "General" },
];

export function KeyboardShortcutsHelp() {
  const [isOpen, setIsOpen] = useState(false);

  // Toggle shortcuts help with Mod+/
  useHotkey("Mod+/", () => {
    setIsOpen(!isOpen);
  });

  if (!isOpen) return null;

  const categories = Array.from(new Set(shortcuts.map((s) => s.category)));

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={() => setIsOpen(false)}
    >
      <Card
        className="w-full max-w-2xl bg-[#0d1014] border-border flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">⌨️</span>
              <MonoText
                size="xs"
                uppercase
                className="text-[11px] tracking-[2px]"
              >
                Keyboard Shortcuts
              </MonoText>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
            >
              ×
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 min-h-0 p-4">
          <div className="space-y-4">
            {categories.map((category) => (
              <div key={category}>
                <MonoText
                  size="xs"
                  color="muted"
                  uppercase
                  className="text-[9px] tracking-[2px] mb-2"
                >
                  {category}
                </MonoText>
                <div className="space-y-1">
                  {shortcuts
                    .filter((s) => s.category === category)
                    .map((shortcut, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 rounded bg-card hover:bg-[rgba(0,229,160,0.05)] border border-transparent hover:border-green-500/30"
                      >
                        <MonoText size="xs" className="text-[10px]">
                          {shortcut.description}
                        </MonoText>
                        <kbd className="px-2 py-1 text-[10px] font-mono bg-[#0d1014] rounded border border-border text-green-500">
                          {formatForDisplay(shortcut.key)}
                        </kbd>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="p-3 border-t border-border">
          <MonoText size="xs" color="muted" className="text-[9px]">
            Press{" "}
            <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-muted rounded border border-border">
              {formatForDisplay("Mod+/")}
            </kbd>{" "}
            to toggle this help, or{" "}
            <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-muted rounded border border-border">
              Esc
            </kbd>{" "}
            to close
          </MonoText>
        </div>
      </Card>
    </div>
  );
}
