import { Button } from "@/components/ui/button";
import { MonoText } from "@/components/primitives";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePOSStore } from "@/stores/usePOSStore";
import { formatCurrency } from "@/lib/constants";
import type { CartItem, Payment } from "@meditrack/schema";

interface ReceiptPreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReceiptPreviewDialog({
  isOpen,
  onClose,
}: ReceiptPreviewDialogProps) {
  const cartItems = usePOSStore((state) => state.cartItems);
  const selectedCustomer = usePOSStore((state) => state.selectedCustomer);
  const taxRate = usePOSStore((state) => state.taxRate);
  const additionalDiscountType = usePOSStore(
    (state) => state.additionalDiscountType,
  );
  const additionalDiscountValue = usePOSStore(
    (state) => state.additionalDiscountValue,
  );
  const payments = usePOSStore((state) => state.payments);

  // Calculate totals
  const calculateTotals = () => {
    // Calculate subtotal (before any discounts)
    const subtotal = cartItems.reduce((sum, item) => {
      return sum + item.price * item.unitQuantity;
    }, 0);

    // Calculate item-level discounts
    const itemDiscounts = cartItems.reduce((sum, item) => {
      if (!item.discountType || !item.discountValue) return sum;

      const itemSubtotal = item.price * item.unitQuantity;
      const discount =
        item.discountType === "PERCENT"
          ? (itemSubtotal * item.discountValue) / 100
          : item.discountValue;

      return sum + discount;
    }, 0);

    // Calculate subtotal after item discounts
    const subtotalAfterItemDiscounts = subtotal - itemDiscounts;

    // Calculate additional discount
    let additionalDiscount = 0;
    if (additionalDiscountType && additionalDiscountValue) {
      additionalDiscount =
        additionalDiscountType === "PERCENT"
          ? (subtotalAfterItemDiscounts * additionalDiscountValue) / 100
          : additionalDiscountValue;
    }

    // Calculate subtotal after all discounts
    const subtotalAfterAllDiscounts =
      subtotalAfterItemDiscounts - additionalDiscount;

    // Calculate tax
    const taxAmount = (subtotalAfterAllDiscounts * taxRate) / 100;

    // Calculate total
    const total = subtotalAfterAllDiscounts + taxAmount;

    // Calculate total paid
    const totalPaid = payments.reduce(
      (sum, payment) => sum + payment.amount,
      0,
    );

    // Calculate change (only for cash payments)
    const cashPayment = payments.find((p) => p.method === "CASH");
    const change = cashPayment ? totalPaid - total : 0;

    return {
      subtotal,
      itemDiscounts,
      additionalDiscount,
      taxAmount,
      total,
      totalPaid,
      change,
    };
  };

  const totals = calculateTotals();

  const handlePrint = () => {
    window.print();
  };

  const formatTimestamp = () => {
    const now = new Date();
    return now.toLocaleString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  };

  const generateTransactionId = () => {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0].replace(/-/g, "");
    const timeStr = now.toTimeString().split(" ")[0].replace(/:/g, "");
    return `TXN-${dateStr}-${timeStr}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-[#0d1014] border-border p-0 gap-0 h-[85vh] flex flex-col">
        <DialogHeader className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="text-lg">🧾</span>
            <DialogTitle className="font-mono text-[10px] tracking-[2px] uppercase text-muted-foreground font-normal">
              Receipt Preview
            </DialogTitle>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 p-6">
          <div
            id="receipt-content"
            className="receipt-container max-w-[400px] mx-auto"
          >
            {/* Receipt Header */}
            <div className="text-center mb-6">
              <MonoText
                size="md"
                color="primary"
                className="block font-bold mb-1"
              >
                PHARMACARE PHARMACY
              </MonoText>
              <MonoText size="xs" color="muted" className="block">
                123 Medical Center Drive
              </MonoText>
              <MonoText size="xs" color="muted" className="block">
                City, State 12345
              </MonoText>
              <MonoText size="xs" color="muted" className="block mb-2">
                Phone: (555) 123-4567
              </MonoText>
              <div className="border-t border-border my-3" />
            </div>

            {/* Transaction Info */}
            <div className="mb-4">
              <MonoText size="xs" color="muted" className="block">
                Transaction #: {generateTransactionId()}
              </MonoText>
              <MonoText size="xs" color="muted" className="block">
                Date: {formatTimestamp()}
              </MonoText>
              <MonoText size="xs" color="muted" className="block">
                Cashier: Current User
              </MonoText>
              <MonoText size="xs" color="muted" className="block">
                Register: #1
              </MonoText>
            </div>

            {/* Customer Info */}
            {selectedCustomer && (
              <div className="mb-4">
                <MonoText size="xs" color="primary" className="block">
                  Customer: {selectedCustomer.name}
                </MonoText>
                {selectedCustomer.phoneNumbers &&
                  selectedCustomer.phoneNumbers.length > 0 && (
                    <MonoText size="xs" color="muted" className="block">
                      Phone:{" "}
                      {selectedCustomer.phoneNumbers.find((p) => p.isPrimary)
                        ?.number || selectedCustomer.phoneNumbers[0]?.number}
                    </MonoText>
                  )}
              </div>
            )}

            <div className="border-t border-border my-3" />

            {/* Items */}
            <div className="mb-4">
              <MonoText
                size="xs"
                color="primary"
                uppercase
                className="block mb-2"
              >
                Items
              </MonoText>
              {cartItems.map((item) => {
                const itemSubtotal = item.price * item.unitQuantity;
                const itemDiscount =
                  item.discountType && item.discountValue
                    ? item.discountType === "PERCENT"
                      ? (itemSubtotal * item.discountValue) / 100
                      : item.discountValue
                    : 0;
                const itemTotal = itemSubtotal - itemDiscount;

                return (
                  <div key={item.cartItemId} className="mb-3">
                    <MonoText size="xs" color="primary" className="block">
                      {item.name}
                    </MonoText>
                    {item.batchNumber && (
                      <MonoText size="xs" color="muted" className="block">
                        Batch: {item.batchNumber}
                      </MonoText>
                    )}
                    <div className="flex justify-between">
                      <MonoText size="xs" color="muted">
                        {item.unitQuantity} {item.unitName} @{" "}
                        {formatCurrency(item.price)} ea
                      </MonoText>
                      <MonoText size="xs" color="primary">
                        {formatCurrency(itemSubtotal)}
                      </MonoText>
                    </div>
                    {itemDiscount > 0 && (
                      <div className="flex justify-between">
                        <MonoText size="xs" color="orange">
                          Discount (
                          {item.discountType === "PERCENT"
                            ? `${item.discountValue}%`
                            : formatCurrency(item.discountValue!)}
                          )
                        </MonoText>
                        <MonoText size="xs" color="orange">
                          -{formatCurrency(itemDiscount)}
                        </MonoText>
                      </div>
                    )}
                    {item.expiryDate && (
                      <MonoText size="xs" color="muted" className="block">
                        Exp: {item.expiryDate}
                      </MonoText>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-border my-3" />

            {/* Totals */}
            <div className="mb-4">
              <div className="flex justify-between mb-1">
                <MonoText size="xs" color="muted">
                  Subtotal:
                </MonoText>
                <MonoText size="xs" color="primary">
                  {formatCurrency(totals.subtotal)}
                </MonoText>
              </div>
              {totals.itemDiscounts > 0 && (
                <div className="flex justify-between mb-1">
                  <MonoText size="xs" color="orange">
                    Item Discounts:
                  </MonoText>
                  <MonoText size="xs" color="orange">
                    -{formatCurrency(totals.itemDiscounts)}
                  </MonoText>
                </div>
              )}
              {totals.additionalDiscount > 0 && (
                <div className="flex justify-between mb-1">
                  <MonoText size="xs" color="orange">
                    Additional Discount (
                    {additionalDiscountType === "PERCENT"
                      ? `${additionalDiscountValue}%`
                      : formatCurrency(additionalDiscountValue!)}
                    ):
                  </MonoText>
                  <MonoText size="xs" color="orange">
                    -{formatCurrency(totals.additionalDiscount)}
                  </MonoText>
                </div>
              )}
              {totals.taxAmount > 0 && (
                <div className="flex justify-between mb-1">
                  <MonoText size="xs" color="muted">
                    Tax ({taxRate}%):
                  </MonoText>
                  <MonoText size="xs" color="primary">
                    +{formatCurrency(totals.taxAmount)}
                  </MonoText>
                </div>
              )}
            </div>

            <div className="border-t border-border my-3" />

            {/* Total */}
            <div className="flex justify-between mb-4">
              <MonoText size="md" color="primary" className="font-bold">
                TOTAL:
              </MonoText>
              <MonoText size="md" color="green" className="font-bold">
                {formatCurrency(totals.total)}
              </MonoText>
            </div>

            <div className="border-t border-border my-3" />

            {/* Payment */}
            {payments.length > 0 && (
              <div className="mb-4">
                <MonoText
                  size="xs"
                  color="primary"
                  uppercase
                  className="block mb-2"
                >
                  Payment
                </MonoText>
                {payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between mb-1">
                    <MonoText size="xs" color="muted">
                      {payment.method.charAt(0).toUpperCase() +
                        payment.method.slice(1)}
                      :
                    </MonoText>
                    <MonoText size="xs" color="primary">
                      {formatCurrency(payment.amount)}
                    </MonoText>
                  </div>
                ))}
                {totals.change > 0 && (
                  <div className="flex justify-between mt-2">
                    <MonoText size="xs" color="green" className="font-bold">
                      Change:
                    </MonoText>
                    <MonoText size="xs" color="green" className="font-bold">
                      {formatCurrency(totals.change)}
                    </MonoText>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-border my-3" />

            {/* Footer */}
            <div className="text-center mt-6">
              <MonoText size="xs" color="muted" className="block mb-2">
                Thank you for your purchase!
              </MonoText>
              <MonoText size="xs" color="muted" className="block mb-2">
                Visit us at www.pharmacare.com
              </MonoText>
              <MonoText size="xs" color="muted" className="block mt-4">
                *** This is a legal receipt ***
              </MonoText>
            </div>
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="font-mono text-[10px] uppercase tracking-[2px]"
          >
            Close
          </Button>
          <Button
            onClick={handlePrint}
            className="font-mono text-[10px] uppercase tracking-[2px] bg-[#00e5a0] text-black hover:bg-[#00cc8e]"
          >
            🖨️ Print
          </Button>
        </div>
      </DialogContent>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #receipt-content,
          #receipt-content * {
            visibility: visible;
          }
          #receipt-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 80mm;
            font-family: 'Courier New', monospace;
            font-size: 10pt;
            color: black;
            background: white;
          }
          .receipt-container {
            max-width: 80mm !important;
            margin: 0 !important;
            padding: 5mm !important;
          }
        }
      `}</style>
    </Dialog>
  );
}
