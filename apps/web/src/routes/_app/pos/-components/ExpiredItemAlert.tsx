import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MonoText } from "@/components/primitives";
import { formatCurrency } from "@/lib/constants";

interface ExpiredItemAlertProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  unitName: string;
  purchasePrice: number;
}

export function ExpiredItemAlert({
  isOpen,
  onClose,
  productName,
  batchNumber,
  expiryDate,
  quantity,
  unitName,
  purchasePrice,
}: ExpiredItemAlertProps) {
  const expiredDate = new Date(expiryDate);
  const daysExpired = Math.floor(
    (Date.now() - expiredDate.getTime()) / (1000 * 60 * 60 * 24),
  );

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="bg-[#0d1014] border-2 border-red-500 max-w-md!">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="text-5xl animate-pulse">⚠️</div>
            <div className="flex-1">
              <AlertDialogTitle className="text-red-500 text-[16px] font-bold mb-1">
                EXPIRED PRODUCT DETECTED
              </AlertDialogTitle>
              <MonoText
                size="xs"
                className="text-[10px] text-red-400 uppercase tracking-[1.5px]"
              >
                Sale Prohibited by Regulation
              </MonoText>
            </div>
          </div>
          <AlertDialogDescription className="space-y-3 pt-3">
            {/* Product Info */}
            <div className="bg-red-950/30 border border-red-900 rounded-md p-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="text-[12px] font-medium text-foreground mb-1">
                    {productName}
                  </div>
                  <MonoText size="xs" className="text-[10px] text-red-400">
                    Batch: {batchNumber}
                  </MonoText>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-red-500 font-bold">
                    ❌ EXPIRED
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-red-900">
                <div className="space-y-0.5">
                  <MonoText
                    size="xs"
                    className="text-[9px] text-muted-foreground block"
                  >
                    Expiry Date
                  </MonoText>
                  <MonoText
                    size="xs"
                    className="text-[11px] text-red-400 block"
                  >
                    {expiredDate.toLocaleDateString()}
                  </MonoText>
                </div>
                <div className="space-y-0.5">
                  <MonoText
                    size="xs"
                    className="text-[9px] text-muted-foreground block"
                  >
                    Days Expired
                  </MonoText>
                  <MonoText
                    size="xs"
                    className="text-[11px] text-red-400 block"
                  >
                    {daysExpired} days ago
                  </MonoText>
                </div>
                <div className="space-y-0.5">
                  <MonoText
                    size="xs"
                    className="text-[9px] text-muted-foreground block"
                  >
                    Quantity
                  </MonoText>
                  <MonoText size="xs" className="text-[11px] block">
                    {quantity} {unitName}
                  </MonoText>
                </div>
                <div className="space-y-0.5">
                  <MonoText
                    size="xs"
                    className="text-[9px] text-muted-foreground block"
                  >
                    Cost Value
                  </MonoText>
                  <MonoText size="xs" className="text-[11px] block">
                    {formatCurrency(purchasePrice * quantity)}
                  </MonoText>
                </div>
              </div>
            </div>

            {/* Warning Message */}
            <div className="bg-orange-950/20 border border-orange-900 rounded-md p-3">
              <div className="flex items-start gap-3">
                <span className="text-[16px] mt-0.5 shrink-0">🚫</span>
                <div className="flex-1 min-w-0">
                  <MonoText
                    size="xs"
                    className="text-[10px] text-orange-400 font-bold mb-2 uppercase tracking-[1px] block"
                  >
                    Regulatory Violation
                  </MonoText>
                  <div className="text-[10px] text-muted-foreground leading-relaxed">
                    Selling expired pharmaceutical products is illegal and poses
                    serious health risks to patients. This item must be removed
                    from inventory and disposed of properly.
                  </div>
                </div>
              </div>
            </div>

            {/* Action Required */}
            <div className="bg-card border border-border rounded-md p-3">
              <div className="flex items-start gap-3">
                <span className="text-[16px] mt-0.5 shrink-0">📋</span>
                <div className="flex-1 min-w-0">
                  <MonoText
                    size="xs"
                    className="text-[10px] text-green-500 font-bold mb-2 uppercase tracking-[1px] block"
                  >
                    Recommended Actions
                  </MonoText>
                  <ul className="space-y-2 mt-2">
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 text-[10px] mt-0.5 shrink-0">
                        •
                      </span>
                      <span className="text-[9px] text-muted-foreground flex-1">
                        Quarantine this batch immediately
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 text-[10px] mt-0.5 shrink-0">
                        •
                      </span>
                      <span className="text-[9px] text-muted-foreground flex-1">
                        Document disposal in inventory system
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 text-[10px] mt-0.5 shrink-0">
                        •
                      </span>
                      <span className="text-[9px] text-muted-foreground flex-1">
                        Select a valid batch with future expiry date
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:gap-2">
          <AlertDialogCancel className="font-mono text-[10px] tracking-[0.5px] uppercase bg-card border-border hover:bg-[rgba(0,229,160,0.05)] h-9 w-full sm:w-auto">
            Select Different Batch
          </AlertDialogCancel>
          <AlertDialogAction className="font-mono text-[10px] tracking-[0.5px] uppercase bg-red-600 text-white hover:bg-red-700 h-9 w-full sm:w-auto">
            Understood
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
