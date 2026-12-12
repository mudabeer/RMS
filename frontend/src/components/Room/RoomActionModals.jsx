import { useState } from "react";
import api from "../../api/axios";

/**
 * Shared modal dialog for creating a new room or joining an existing room via VCO.
 * @param {object} props
 * @param {"create"|"join"|null} props.mode - Active modal mode, or null when closed.
 * @param {() => void} props.onClose - Callback to close the modal.
 * @param {() => Promise<void>|void} props.onSuccess - Callback after room creation or join succeeds.
 */
function RoomActionModals({ mode, onClose, onSuccess }) {
  const [roomName, setRoomName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [joinStep, setJoinStep] = useState("room");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!mode) return null;

  const resetAndClose = () => {
    if (submitting) return;
    setRoomName("");
    setRoomCode("");
    setVerificationCode("");
    setJoinStep("room");
    setActionError("");
    setActionMessage("");
    onClose();
  };

  const handleCreateRoom = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setActionError("");
    try {
      await api.post("/room", { roomName: roomName.trim() });
      await onSuccess?.();
      setRoomName("");
      onClose();
    } catch (error) {
      setActionError(error.response?.data?.msg || "Unable to create the room.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestInvite = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setActionError("");
    try {
      const response = await api.post("/room/gen-vco", { roomCode: roomCode.trim() });
      setActionMessage(
        response.data?.msg || "A verification code was sent to the room creator."
      );
      setJoinStep("verification");
    } catch (error) {
      setActionError(
        error.response?.data?.msg || "Unable to request a verification code."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinRoom = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setActionError("");
    try {
      await api.patch("/room/join-room", { vco: verificationCode.trim() });
      await onSuccess?.();
      setRoomCode("");
      setVerificationCode("");
      setJoinStep("room");
      setActionMessage("");
      onClose();
    } catch (error) {
      setActionError(error.response?.data?.msg || "Unable to join the room.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) resetAndClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-action-dialog-title"
        className="w-full max-w-[32rem] rounded-2xl bg-surface-container-lowest p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2
            id="room-action-dialog-title"
            className="font-headline-md text-headline-md font-semibold text-on-surface"
          >
            {mode === "create" ? "Create a room" : "Join a room"}
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            disabled={submitting}
            aria-label="Close dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-on-surface-variant hover:bg-surface-container disabled:opacity-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {mode === "create" && (
          <form onSubmit={handleCreateRoom} className="space-y-4">
            <label
              className="block text-sm font-medium text-on-surface"
              htmlFor="create-room-name"
            >
              Room name
            </label>
            <input
              id="create-room-name"
              autoFocus
              required
              maxLength={80}
              value={roomName}
              onChange={(event) => setRoomName(event.target.value)}
              placeholder="e.g. Greenview Flat"
              className="min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface px-4 py-3 text-on-surface outline-none focus:border-primary"
            />
            {actionError && (
              <p role="alert" className="text-sm text-error">
                {actionError}
              </p>
            )}
            <button
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg bg-primary px-4 py-3 font-semibold text-on-primary hover:bg-surface-tint disabled:opacity-60"
            >
              {submitting ? "Creating…" : "Create room"}
            </button>
          </form>
        )}

        {mode === "join" &&
          (joinStep === "room" ? (
            <form onSubmit={handleRequestInvite} className="space-y-4">
              <p className="text-sm text-on-surface-variant">
                Enter the room invite code. The room creator will receive a
                verification code to approve your request.
              </p>
              <label
                className="block text-sm font-medium text-on-surface"
                htmlFor="join-room-code"
              >
                Room invite code
              </label>
              <input
                id="join-room-code"
                autoFocus
                required
                value={roomCode}
                onChange={(event) => setRoomCode(event.target.value)}
                placeholder="Enter invite code"
                className="min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface px-4 py-3 text-on-surface outline-none focus:border-primary"
              />
              {actionError && (
                <p role="alert" className="text-sm text-error">
                  {actionError}
                </p>
              )}
              <button
                disabled={submitting}
                className="min-h-[44px] w-full rounded-lg bg-primary px-4 py-3 font-semibold text-on-primary hover:bg-surface-tint disabled:opacity-60"
              >
                {submitting ? "Requesting…" : "Request to join"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinRoom} className="space-y-4">
              <p className="text-sm text-on-surface-variant">
                {actionMessage} Enter the verification code when you receive it.
              </p>
              <label
                className="block text-sm font-medium text-on-surface"
                htmlFor="join-verification-code"
              >
                Verification code
              </label>
              <input
                id="join-verification-code"
                autoFocus
                required
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value)}
                placeholder="Enter verification code"
                className="min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface px-4 py-3 text-on-surface outline-none focus:border-primary"
              />
              {actionError && (
                <p role="alert" className="text-sm text-error">
                  {actionError}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setJoinStep("room");
                    setActionError("");
                  }}
                  className="min-h-[44px] rounded-lg border border-outline-variant px-4 py-3 font-semibold text-on-surface hover:bg-surface-container disabled:opacity-60"
                >
                  Back
                </button>
                <button
                  disabled={submitting}
                  className="min-h-[44px] flex-1 rounded-lg bg-primary px-4 py-3 font-semibold text-on-primary hover:bg-surface-tint disabled:opacity-60"
                >
                  {submitting ? "Joining…" : "Join room"}
                </button>
              </div>
            </form>
          ))}
      </section>
    </div>
  );
}

export default RoomActionModals;

