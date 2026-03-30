import { motion } from "motion/react";
import { Copy, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

interface ProductNameCellProps {
  name: string;
}

export function ProductNameCell({ name }: ProductNameCellProps) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <div className="flex-1 min-w-0 group">
      <div className="relative w-full" title={name}>
        <Input
          readOnly
          value={name}
          className="font-medium text-[11px] h-6 px-2 pr-8 py-0 border-0 bg-transparent hover:bg-transparent focus:bg-transparent cursor-text whitespace-nowrap overflow-hidden text-ellipsis w-full"
        />
        <motion.button
          onClick={() => copy(name)}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-5 w-5 flex items-center justify-center rounded hover:bg-slate-700/50 text-muted-foreground hover:text-green-500 transition-colors opacity-0 group-hover:opacity-100"
          whileTap={{ scale: 0.9 }}
          animate={copied ? { scale: [1, 1.2, 1] } : {}}
          transition={{ duration: 0.2 }}
        >
          {copied ? (
            <Check className="h-3 w-3 text-green-500" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
        </motion.button>
      </div>
    </div>
  );
}
