import { useEffect, useState } from "react";
import api from "../../api/axios";

/**
 * Modal for the creditor to record a partial or full debt payment from a member.
 * @param {object} props
 * @param {boolean} props.open - Whether the modal is visible.
 * @param {string} props.roomId - Room ID.
 * @param {string} props.transactionId - Transaction ID.
 * @param {object|null} props.split - Split entry `{ userId, debtAmount, paidAmount, status }`.
 * @param {string} props.memberName - Display name of the debtor.
 * @param {(amount: number) => string} props.formatCurrency - Currency formatter.
 * @param {() => void} props.onClose - Close callback.
 * @param {() => Promise<void>|void} props.onSettled - Success callback.
 */
function SettleUpModal({
  open,
  roomId,
  transactionId,
  split,
  memberName,
  formatCurrency,
  onClose,
  onSettled,
}) {
  const [payment, setPayment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const debtCents = Math.round(Number(split?.debtAmount || 0) * 100);
  const paidCents = Math.round(Number(split?.paidAmount || 0) * 100);
  const dueCents = Math.max(0, debtCents - paidCents);
  const dueAmount = dueCents / 100;

  useEffect(() => {
    if (open && split) {
      setPayment(dueAmount > 0 ? dueAmount.toFixed(2) : "");
      setError("");
    }
  }, [open, split, dueAmount]);

  if (!open || !split) return null;

  const memberId =
    typeof split.userId === "string"
      ? split.userId
      : split.userId?._id || split.userId?.id;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const numericPayment = Number(payment);
    const paymentCents = Math.round(numericPayment * 100);
    if (!Number.isFinite(numericPayment) || paymentCents <= 0) {
      setError("Please enter a valid positive payment amount.");
      return;
    }
    if (paymentCents > dueCents) {
      setError(`Payment cannot exceed the remaining due (${formatCurrency(dueAmount)}).`);
      return;
    }

    setBusy(true);
    setError("");
    try {
      await api.patch(
        `/transaction/${roomId}/${transactionId}/payment/${memberId}`,
        { payment: paymentCents / 100 }
      );
      await onSettled?.();
      onClose();
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to record this payment."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="settle-up-title"
        className="w-full max-w-[28rem] rounded-2xl bg-surface-container-lowest p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3
            id="settle-up-title"
            className="font-headline-md text-headline-md font-semibold text-on-surface"
          >
            Settle up with {memberName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close settle up modal"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-on-surface-variant hover:bg-surface-container disabled:opacity-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-surface-container p-3 text-center text-sm">
          <div>
            <p className="text-xs text-on-surface-variant">Total share</p>
            <p className="mt-0.5 font-semibold">{formatCurrency(debtCents / 100)}</p>
          </div>
          <div>
            <p className="text-xs text-on-surface-variant">Paid</p>
            <p className="mt-0.5 font-semibold">{formatCurrency(paidCents / 100)}</p>
          </div>
          <div>
            <p className="text-xs text-on-surface-variant">Remaining</p>
            <p className="mt-0.5 font-bold text-primary">{formatCurrency(dueAmount)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="settle-payment-amount"
                className="text-sm font-medium text-on-surface"
              >
                Payment amount
              </label>
              <button
                type="button"
                onClick={() => setPayment(dueAmount.toFixed(2))}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Fill full due
              </button>
            </div>
            <input
              id="settle-payment-amount"
              type="number"
              required
              min="0.01"
              max={dueAmount.toFixed(2)}
              step="0.01"
              value={payment}
              onChange={(event) => setPayment(event.target.value)}
              placeholder="0.00"
              className="min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-on-surface outline-none focus:border-primary"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-xl border border-outline-variant px-4 py-2.5 font-semibold text-on-surface hover:bg-surface-container disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              disabled={busy}
              className="min-h-[44px] flex-1 rounded-xl bg-primary px-4 py-2.5 font-semibold text-on-primary hover:bg-surface-tint disabled:opacity-60"
            >
              {busy ? "Recording…" : "Record payment"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default SettleUpModal;

