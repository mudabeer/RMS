import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import SettleUpModal from "./SettleUpModal";

const CATEGORIES = [
  "General",
  "Rent",
  "Utilities",
  "Groceries",
  "Transport",
  "Other",
];

const personId = (person) =>
  typeof person === "string" ? person : person?._id || person?.id;

const statusBadgeClass = (status) => {
  if (status === "Paid") return "bg-primary/10 text-primary";
  if (status === "Partial") return "bg-secondary-container/50 text-secondary";
  return "bg-error-container/50 text-error";
};

/**
 * Modal displaying full expense details, split breakdown with Paid/Partial/Pending tags,
 * payer edit/delete actions, and creditor Settle Up triggers.
 */
function ExpenseDetailModal({
  open,
  roomId,
  transactionId,
  members,
  currentUserId,
  formatCurrency,
  formatDate,
  onClose,
  onUpdated,
}) {
  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", category: "General" });
  const [busy, setBusy] = useState(false);
  const [settleSplit, setSettleSplit] = useState(null);

  const memberNameById = (idOrObj) => {
    if (idOrObj && typeof idOrObj === "object" && idOrObj.name) {
      return idOrObj.name;
    }
    const id = personId(idOrObj);
    const match = members.find((m) => personId(m.user) === id);
    return match?.user?.name || "Room member";
  };

  const fetchDetail = useCallback(async () => {
    if (!open || !transactionId) return;
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/transaction/${roomId}/${transactionId}`);
      const tx = response.data?.data ?? null;
      setTransaction(tx);
      if (tx) {
        setEditForm({
          title: tx.title || "",
          category: tx.category || "General",
        });
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to load expense details."
      );
    } finally {
      setLoading(false);
    }
  }, [open, roomId, transactionId]);

  useEffect(() => {
    if (open && transactionId) {
      setEditing(false);
      setConfirmDelete(false);
      setSettleSplit(null);
      fetchDetail();
    }
  }, [open, transactionId, fetchDetail]);

  if (!open || !transactionId) return null;

  const isPayer =
    transaction && personId(transaction.paidBy) === currentUserId;

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.patch(`/transaction/${roomId}/${transactionId}`, {
        title: editForm.title.trim(),
        category: editForm.category,
      });
      setEditing(false);
      await fetchDetail();
      await onUpdated?.();
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to update this expense."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setError("");
    try {
      await api.delete(`/transaction/${roomId}/${transactionId}`);
      await onUpdated?.();
      onClose();
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to delete this expense."
      );
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-detail-title"
        className="max-h-[90vh] w-full max-w-[36rem] overflow-y-auto rounded-2xl bg-surface-container-lowest p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Expense details
            </p>
            <h2
              id="expense-detail-title"
              className="mt-1 break-words font-headline-md text-headline-md font-semibold text-on-surface"
            >
              {transaction?.title || "Loading…"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close expense details"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg p-2 text-on-surface-variant hover:bg-surface-container disabled:opacity-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {loading && (
          <p className="py-6 text-sm text-on-surface-variant">
            Loading expense details…
          </p>
        )}

        {error && (
          <p role="alert" className="mb-4 text-sm text-error">
            {error}
          </p>
        )}

        {!loading && transaction && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-container p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-on-surface-variant">Total amount</p>
                <p className="mt-0.5 text-lg font-bold text-on-surface">
                  {formatCurrency(transaction.amount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">Paid by</p>
                <p className="mt-0.5 truncate font-semibold text-on-surface">
                  {memberNameById(transaction.paidBy)}
                  {isPayer ? " (You)" : ""}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-on-surface-variant">
                  Category · Date
                </p>
                <p className="mt-0.5 text-sm font-medium text-on-surface">
                  {transaction.category || "General"} ·{" "}
                  {formatDate(transaction.createdAt)}
                </p>
              </div>
            </div>

            {editing && isPayer && (
              <form
                onSubmit={handleSaveEdit}
                className="space-y-3 rounded-xl border border-outline-variant bg-surface p-4"
              >
                <label className="block space-y-1 text-sm font-medium text-on-surface">
                  Description
                  <input
                    required
                    maxLength={120}
                    value={editForm.title}
                    onChange={(event) =>
                      setEditForm({ ...editForm, title: event.target.value })
                    }
                    className="min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface outline-none focus:border-primary"
                  />
                </label>
                <label className="block space-y-1 text-sm font-medium text-on-surface">
                  Category
                  <select
                    value={editForm.category}
                    onChange={(event) =>
                      setEditForm({ ...editForm, category: event.target.value })
                    }
                    className="min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface outline-none focus:border-primary"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(false)}
                    className="min-h-[44px] flex-1 rounded-lg border border-outline-variant px-4 py-2 font-semibold text-on-surface hover:bg-surface-container"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={busy}
                    className="min-h-[44px] flex-1 rounded-lg bg-primary px-4 py-2 font-semibold text-on-primary hover:bg-surface-tint disabled:opacity-60"
                  >
                    {busy ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            <div>
              <h3 className="mb-3 text-sm font-semibold text-on-surface">
                Split breakdown ({transaction.splitAmong?.length || 0} members)
              </h3>
              <div className="divide-y divide-surface-variant rounded-xl border border-outline-variant/60">
                {(transaction.splitAmong ?? []).map((split) => {
                  const splitUserId = personId(split.userId);
                  const debt = Number(split.debtAmount || 0);
                  const paid = Number(split.paidAmount || 0);
                  const remaining = Math.max(
                    0,
                    (Math.round(debt * 100) - Math.round(paid * 100)) / 100
                  );
                  const status = split.status || "Pending";

                  return (
                    <div
                      key={splitUserId}
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-semibold text-on-surface">
                            {memberNameById(split.userId)}
                            {splitUserId === currentUserId ? " (You)" : ""}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(status)}`}
                          >
                            {status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-on-surface-variant">
                          Share: {formatCurrency(debt)} · Paid:{" "}
                          {formatCurrency(paid)}
                          {remaining > 0
                            ? ` · Due: ${formatCurrency(remaining)}`
                            : ""}
                        </p>
                      </div>

                      {isPayer && status !== "Paid" && (
                        <button
                          type="button"
                          onClick={() => setSettleSplit(split)}
                          className="min-h-[44px] shrink-0 rounded-lg bg-primary/10 px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary/20"
                        >
                          Settle up
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {isPayer && (
              <div className="border-t border-surface-variant pt-4">
                {!confirmDelete ? (
                  <div className="flex flex-wrap gap-3">
                    {!editing && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setEditing(true)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-outline-variant px-4 py-2.5 font-semibold text-on-surface hover:bg-surface-container"
                      >
                        <span className="material-symbols-outlined text-lg">
                          edit
                        </span>
                        Edit expense
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-error/40 px-4 py-2.5 font-semibold text-error hover:bg-error-container/40"
                    >
                      <span className="material-symbols-outlined text-lg">
                        delete
                      </span>
                      Delete expense
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl bg-error-container/30 p-4">
                    <p className="text-sm font-medium text-on-error-container">
                      Delete this expense? This cannot be undone.
                    </p>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[44px] flex-1 rounded-lg border border-outline-variant bg-surface px-4 py-2 font-semibold text-on-surface"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleDelete}
                        className="min-h-[44px] flex-1 rounded-lg bg-error px-4 py-2 font-semibold text-on-error disabled:opacity-60"
                      >
                        {busy ? "Deleting…" : "Confirm delete"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      <SettleUpModal
        open={Boolean(settleSplit)}
        roomId={roomId}
        transactionId={transactionId}
        split={settleSplit}
        memberName={settleSplit ? memberNameById(settleSplit.userId) : ""}
        formatCurrency={formatCurrency}
        onClose={() => setSettleSplit(null)}
        onSettled={async () => {
          await fetchDetail();
          await onUpdated?.();
        }}
      />
    </div>
  );
}

export default ExpenseDetailModal;

