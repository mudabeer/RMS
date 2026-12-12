import { useEffect, useState } from "react";
import api from "../../api/axios";

/**
 * Modal for the room creator to rename or delete a room.
 * @param {object} props
 * @param {boolean} props.open - Whether the modal is visible.
 * @param {object|null} props.room - Current room document.
 * @param {() => void} props.onClose - Callback to close the modal.
 * @param {(newName: string) => Promise<void>|void} props.onRenamed - Callback after renaming succeeds.
 * @param {() => Promise<void>|void} props.onDeleted - Callback after deleting succeeds.
 */
function RoomSettingsModal({ open, room, onClose, onRenamed, onDeleted }) {
  const [name, setName] = useState(room?.name || "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setName(room?.name || "");
      setConfirmDelete(false);
      setError("");
    }
  }, [open, room?.name]);

  if (!open || !room) return null;

  const handleRename = async (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please provide a room name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.patch(`/room/${room._id}`, { name: trimmed });
      await onRenamed?.(trimmed);
      onClose();
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to rename this room."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setError("");
    try {
      await api.delete(`/room/${room._id}`);
      await onDeleted?.();
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to delete this room."
      );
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
        aria-labelledby="room-settings-title"
        className="w-full max-w-[32rem] rounded-2xl bg-surface-container-lowest p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2
            id="room-settings-title"
            className="font-headline-md text-headline-md font-semibold text-on-surface"
          >
            Room settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close room settings"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-on-surface-variant hover:bg-surface-container disabled:opacity-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleRename} className="space-y-4">
          <label
            htmlFor="settings-room-name"
            className="block text-sm font-medium text-on-surface"
          >
            Room name
          </label>
          <input
            id="settings-room-name"
            required
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-on-surface outline-none focus:border-primary"
          />
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="min-h-[44px] w-full rounded-xl bg-primary px-4 py-3 font-semibold text-on-primary hover:bg-surface-tint disabled:opacity-60"
          >
            {busy && !confirmDelete ? "Saving…" : "Save room name"}
          </button>
        </form>

        <div className="mt-6 border-t border-surface-variant pt-5">
          <h3 className="text-sm font-semibold text-error">Danger zone</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            Deleting this room permanently removes all expenses, chores, and
            membership records.
          </p>
          {!confirmDelete ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
              className="mt-4 min-h-[44px] w-full rounded-xl border border-error/40 px-4 py-3 font-semibold text-error hover:bg-error-container/40 disabled:opacity-60"
            >
              Delete room
            </button>
          ) : (
            <div className="mt-4 space-y-3 rounded-xl bg-error-container/30 p-4">
              <p className="text-sm font-medium text-on-error-container">
                Are you sure you want to delete "{room.name}"? This cannot be
                undone.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[44px] flex-1 rounded-lg border border-outline-variant bg-surface px-4 py-2 font-semibold text-on-surface hover:bg-surface-container disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="min-h-[44px] flex-1 rounded-lg bg-error px-4 py-2 font-semibold text-on-error hover:opacity-90 disabled:opacity-60"
                >
                  {busy ? "Deleting…" : "Confirm delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default RoomSettingsModal;

