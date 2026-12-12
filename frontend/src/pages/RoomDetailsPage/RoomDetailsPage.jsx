import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import RoomSettingsModal from "../../components/Room/RoomSettingsModal";
import ExpenseDetailModal from "../../components/Room/ExpenseDetailModal";

const tabs = ["Overview", "Members", "Expenses", "Chores"];
const EXPENSE_CATEGORIES = [
  "General",
  "Rent",
  "Utilities",
  "Groceries",
  "Transport",
  "Other",
];
const EXPENSES_PER_PAGE = 10;

const personId = (person) =>
  typeof person === "string" ? person : person?._id || person?.id;

const formatCurrency = (amount) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "No due date";

function RoomDetailsPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState("Overview");
  const [room, setRoom] = useState(null);
  const [allExpenses, setAllExpenses] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [expensePages, setExpensePages] = useState(1);
  const [expensePage, setExpensePage] = useState(1);
  const [expenseFilters, setExpenseFilters] = useState({
    search: "",
    category: "all",
    paidBy: "",
    minAmount: "",
    maxAmount: "",
    sort: "latest",
  });
  const [debouncedExpenseSearch, setDebouncedExpenseSearch] = useState("");
  const [chores, setChores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    amount: "",
    category: "General",
    splitType: "allRoomMember",
    members: [],
  });
  const [choreForm, setChoreForm] = useState({
    title: "",
    assignedTo: "",
    dueDate: "",
  });
  const [busy, setBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedExpenseId, setSelectedExpenseId] = useState(null);
  const [confirmRemoveMemberId, setConfirmRemoveMemberId] = useState(null);
  const [memberBusyId, setMemberBusyId] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedExpenseSearch(expenseFilters.search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [expenseFilters.search]);

  const loadAllExpensesSummary = useCallback(async () => {
    const response = await api.get(`/transaction/${roomId}`, {
      params: { limit: 1000, sort: "latest" },
    });
    setAllExpenses(response.data?.data?.transactions ?? []);
  }, [roomId]);

  const loadFilteredExpenses = useCallback(async () => {
    setExpensesLoading(true);
    try {
      const params = {
        page: expensePage,
        limit: EXPENSES_PER_PAGE,
        sort: expenseFilters.sort,
      };
      if (debouncedExpenseSearch) params.search = debouncedExpenseSearch;
      if (expenseFilters.category && expenseFilters.category !== "all") {
        params.category = expenseFilters.category;
      }
      if (expenseFilters.paidBy) params.paidBy = expenseFilters.paidBy;

      const numericParts = [];
      if (
        expenseFilters.minAmount !== "" &&
        Number.isFinite(Number(expenseFilters.minAmount))
      ) {
        numericParts.push(`amount>=${Number(expenseFilters.minAmount)}`);
      }
      if (
        expenseFilters.maxAmount !== "" &&
        Number.isFinite(Number(expenseFilters.maxAmount))
      ) {
        numericParts.push(`amount<=${Number(expenseFilters.maxAmount)}`);
      }
      if (numericParts.length > 0) {
        params.numericFilters = numericParts.join(",");
      }

      const response = await api.get(`/transaction/${roomId}`, { params });
      const data = response.data?.data ?? {};
      setExpenses(data.transactions ?? []);
      setExpenseTotal(data.totaltransactionss ?? 0);
      setExpensePages(Math.max(1, data.numOfPages || 1));
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to load room expenses."
      );
    } finally {
      setExpensesLoading(false);
    }
  }, [
    roomId,
    expensePage,
    expenseFilters.sort,
    expenseFilters.category,
    expenseFilters.paidBy,
    expenseFilters.minAmount,
    expenseFilters.maxAmount,
    debouncedExpenseSearch,
  ]);

  const loadChores = useCallback(async () => {
    const response = await api.get(`/chore/${roomId}`);
    setChores(response.data?.data?.chores ?? []);
  }, [roomId]);

  const loadRoomData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [roomResponse] = await Promise.all([
        api.get(`/room/${roomId}`),
        loadAllExpensesSummary(),
        loadChores(),
      ]);
      setRoom(roomResponse.data?.data ?? null);
    } catch (requestError) {
      setError(requestError.response?.data?.msg || "Unable to load this room.");
    } finally {
      setLoading(false);
    }
  }, [roomId, loadAllExpensesSummary, loadChores]);

  useEffect(() => {
    loadRoomData();
  }, [loadRoomData]);

  useEffect(() => {
    loadFilteredExpenses();
  }, [loadFilteredExpenses]);

  const members = useMemo(() => room?.members ?? [], [room?.members]);
  const isCreator =
    Boolean(room) && personId(room.creator) === user?.id;

  const totalSpent = useMemo(
    () =>
      allExpenses.reduce(
        (total, expense) => total + Number(expense.amount || 0),
        0
      ),
    [allExpenses]
  );

  const myBalance = useMemo(
    () =>
      allExpenses.reduce((total, expense) => {
        const myShare = expense.splitAmong?.find(
          (split) => personId(split.userId) === user?.id
        );
        return (
          total +
          (myShare
            ? Number(myShare.debtAmount || 0) - Number(myShare.paidAmount || 0)
            : 0)
        );
      }, 0),
    [allExpenses, user?.id]
  );

  const memberBalances = useMemo(() => {
    const balanceMap = new Map();
    for (const m of members) {
      const id = personId(m.user);
      balanceMap.set(id, {
        userId: id,
        name: m.user?.name || "Room member",
        owesCents: 0,
        owedCents: 0,
      });
    }

    for (const expense of allExpenses) {
      const payerId = personId(expense.paidBy);
      for (const split of expense.splitAmong ?? []) {
        const debtorId = personId(split.userId);
        if (debtorId === payerId) continue;
        const dueCents = Math.max(
          0,
          Math.round(Number(split.debtAmount || 0) * 100) -
            Math.round(Number(split.paidAmount || 0) * 100)
        );
        if (dueCents === 0) continue;

        if (balanceMap.has(debtorId)) {
          balanceMap.get(debtorId).owesCents += dueCents;
        }
        if (balanceMap.has(payerId)) {
          balanceMap.get(payerId).owedCents += dueCents;
        }
      }
    }

    return Array.from(balanceMap.values()).map((entry) => ({
      ...entry,
      owes: entry.owesCents / 100,
      owed: entry.owedCents / 100,
      net: (entry.owedCents - entry.owesCents) / 100,
    }));
  }, [members, allExpenses]);

  const toggleCustomMember = (memberId) => {
    setExpenseForm((prev) => {
      const exists = prev.members.includes(memberId);
      return {
        ...prev,
        members: exists
          ? prev.members.filter((id) => id !== memberId)
          : [...prev.members, memberId],
      };
    });
  };

  const createExpense = async (event) => {
    event.preventDefault();
    if (
      expenseForm.splitType === "custom" &&
      expenseForm.members.length === 0
    ) {
      setError("Please select at least one roommate for a custom split.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const payload = {
        title: expenseForm.title.trim(),
        amount: Number(expenseForm.amount),
        category: expenseForm.category,
        splitType: expenseForm.splitType,
      };
      if (expenseForm.splitType === "custom") {
        payload.members = expenseForm.members;
      }

      await api.post(`/transaction/${roomId}`, payload);
      setExpenseForm({
        title: "",
        amount: "",
        category: "General",
        splitType: "allRoomMember",
        members: [],
      });
      await Promise.all([loadAllExpensesSummary(), loadFilteredExpenses()]);
      setMessage("Expense added.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to add this expense."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    setMemberBusyId(memberId);
    setError("");
    setMessage("");
    try {
      await api.patch(`/room/${roomId}/member/${memberId}`, { role: newRole });
      const roomResponse = await api.get(`/room/${roomId}`);
      setRoom(roomResponse.data?.data ?? null);
      setMessage("Member role updated.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to update member role."
      );
    } finally {
      setMemberBusyId(null);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setMemberBusyId(memberId);
    setError("");
    setMessage("");
    try {
      await api.delete(`/room/${roomId}/member/${memberId}`);
      setConfirmRemoveMemberId(null);
      const roomResponse = await api.get(`/room/${roomId}`);
      setRoom(roomResponse.data?.data ?? null);
      setMessage("Member removed from room.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to remove this member."
      );
      setConfirmRemoveMemberId(null);
    } finally {
      setMemberBusyId(null);
    }
  };

  const createChore = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.post(`/chore/${roomId}`, {
        ...choreForm,
        assignedTo: choreForm.assignedTo || null,
        dueDate: choreForm.dueDate || null,
      });
      setChoreForm({ title: "", assignedTo: "", dueDate: "" });
      await loadChores();
      setMessage("Chore added.");
    } catch (requestError) {
      setError(requestError.response?.data?.msg || "Unable to add this chore.");
    } finally {
      setBusy(false);
    }
  };

  const updateChoreStatus = async (chore) => {
    const status = chore.status === "Completed" ? "Pending" : "Completed";
    try {
      await api.patch(`/chore/${roomId}/${chore._id}`, { status });
      await loadChores();
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to update this chore."
      );
    }
  };

  const removeChore = async (choreId) => {
    try {
      await api.delete(`/chore/${roomId}/${choreId}`);
      await loadChores();
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to delete this chore."
      );
    }
  };

  const copyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setMessage("Invite code copied.");
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  };

  const updateExpenseFilter = (key, value) => {
    setExpenseFilters((prev) => ({ ...prev, [key]: value }));
    setExpensePage(1);
  };

  const clearExpenseFilters = () => {
    setExpenseFilters({
      search: "",
      category: "all",
      paidBy: "",
      minAmount: "",
      maxAmount: "",
      sort: "latest",
    });
    setExpensePage(1);
  };

  return (
    <div className="bg-background p-container-margin md:p-xl">
      <div className="mx-auto w-full max-w-[1200px] space-y-xl">
        <div className="flex items-center justify-between">
          <Link
            to="/my-rooms"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-lg">
              arrow_back
            </span>{" "}
            My Rooms
          </Link>
        </div>
        {loading && <p className="text-on-surface-variant">Loading room…</p>}
        {!loading && error && !room && (
          <div
            role="alert"
            className="rounded-xl bg-error-container p-5 text-on-error-container"
          >
            {error}
          </div>
        )}
        {room && (
          <>
            <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-sm font-semibold text-primary">
                  SHARED SPACE
                </p>
                <h2 className="break-words font-display text-display font-bold">
                  {room.name}
                </h2>
                <p className="mt-2 text-on-surface-variant">
                  {members.length} members · Created{" "}
                  {formatDate(room.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {isCreator && (
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-semibold text-on-surface hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined text-lg">
                      settings
                    </span>
                    Room settings
                  </button>
                )}
                <button
                  type="button"
                  onClick={copyInviteCode}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary hover:bg-surface-tint"
                >
                  <span className="material-symbols-outlined">person_add</span>{" "}
                  Copy invite code
                </button>
              </div>
            </section>

            <nav
              aria-label="Room sections"
              className="flex gap-lg overflow-x-auto border-b border-surface-container-highest"
            >
              {tabs.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  aria-current={tab === item ? "page" : undefined}
                  className={`min-h-[44px] shrink-0 border-b-2 px-1 pb-3 font-label-md text-label-md transition-colors ${tab === item ? "border-primary font-bold text-primary" : "border-transparent text-on-surface-variant hover:border-primary-container hover:text-primary"}`}
                >
                  {item}
                </button>
              ))}
            </nav>

            {(error || message) && (
              <p
                role={error ? "alert" : "status"}
                className={
                  error ? "text-sm text-error" : "text-sm text-primary"
                }
              >
                {error || message}
              </p>
            )}

            {tab === "Overview" && (
              <section className="space-y-lg">
                <div className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    ["Total expenses", formatCurrency(totalSpent), "payments"],
                    [
                      "Your outstanding",
                      formatCurrency(myBalance),
                      "account_balance_wallet",
                    ],
                    ["Members", String(members.length), "group"],
                    [
                      "Open chores",
                      String(
                        chores.filter((chore) => chore.status !== "Completed")
                          .length
                      ),
                      "task_alt",
                    ],
                  ].map(([label, value, icon]) => (
                    <article
                      key={label}
                      className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm"
                    >
                      <span className="material-symbols-outlined text-primary">
                        {icon}
                      </span>
                      <p className="mt-4 text-sm text-on-surface-variant">
                        {label}
                      </p>
                      <p className="mt-1 text-2xl font-bold">{value}</p>
                    </article>
                  ))}
                </div>

                <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-headline-md text-headline-md font-semibold">
                        Member balances
                      </h3>
                      <p className="mt-1 text-sm text-on-surface-variant">
                        Net summary of what each roommate owes or is owed across
                        all room expenses.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {memberBalances.map((entry) => {
                      const isPositive = entry.net > 0;
                      const isNegative = entry.net < 0;
                      return (
                        <div
                          key={entry.userId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant/50 bg-surface p-4"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-on-surface">
                              {entry.name}
                              {entry.userId === user?.id ? " (You)" : ""}
                            </p>
                            <p className="mt-0.5 text-xs text-on-surface-variant">
                              {isPositive
                                ? `Owed ${formatCurrency(entry.owed)}`
                                : isNegative
                                  ? `Owes ${formatCurrency(entry.owes)}`
                                  : "All settled up"}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                              isPositive
                                ? "bg-primary/10 text-primary"
                                : isNegative
                                  ? "bg-error-container/50 text-error"
                                  : "bg-surface-container text-on-surface-variant"
                            }`}
                          >
                            {isPositive
                              ? `+${formatCurrency(entry.net)}`
                              : isNegative
                                ? `-${formatCurrency(Math.abs(entry.net))}`
                                : formatCurrency(0)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-lg lg:grid-cols-2">
                  <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="font-headline-md text-headline-md font-semibold">
                        Recent expenses
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab("Expenses")}
                        className="min-h-[44px] px-2 text-sm font-semibold text-primary"
                      >
                        View all
                      </button>
                    </div>
                    {allExpenses.length === 0 ? (
                      <p className="text-sm text-on-surface-variant">
                        No expenses yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-surface-variant">
                        {allExpenses.slice(0, 4).map((expense) => (
                          <ExpenseRow
                            key={expense._id}
                            expense={expense}
                            currentUserId={user?.id}
                            onSelect={() => setSelectedExpenseId(expense._id)}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                  <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="font-headline-md text-headline-md font-semibold">
                        Chores
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab("Chores")}
                        className="min-h-[44px] px-2 text-sm font-semibold text-primary"
                      >
                        View all
                      </button>
                    </div>
                    {chores.length === 0 ? (
                      <p className="text-sm text-on-surface-variant">
                        No chores have been added.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {chores
                          .filter((chore) => chore.status !== "Completed")
                          .slice(0, 4)
                          .map((chore) => (
                            <div
                              key={chore._id}
                              className="flex items-center justify-between gap-3"
                            >
                              <span className="truncate font-medium">
                                {chore.title}
                              </span>
                              <span className="shrink-0 text-xs text-on-surface-variant">
                                {formatDate(chore.dueDate)}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </section>
                </div>
              </section>
            )}

            {tab === "Members" && (
              <section className="grid grid-cols-1 gap-md lg:grid-cols-12">
                <article className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm lg:col-span-4">
                  <div className="mb-5 flex h-36 items-end rounded-xl bg-gradient-to-br from-primary/15 via-surface-container to-secondary-container/40 p-4">
                    <div>
                      <p className="font-headline-md text-headline-md font-bold">
                        {room.name}
                      </p>
                      <p className="text-sm text-on-surface-variant">
                        {members.length} members
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Invite your roommates with the room code.
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-surface-variant pt-4">
                    <span className="font-mono font-semibold">
                      {room.roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={copyInviteCode}
                      className="min-h-[44px] px-2 text-sm font-semibold text-primary"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="mt-4 border-t border-surface-variant pt-4 text-xs text-on-surface-variant">
                    Created {formatDate(room.createdAt)}
                  </p>
                </article>
                <article className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm lg:col-span-8">
                  <h3 className="mb-4 font-headline-md text-headline-md font-semibold">
                    Room members
                  </h3>
                  <div className="divide-y divide-surface-variant">
                    {members.map((member) => {
                      const mId = personId(member.user);
                      const isTargetCreator =
                        mId === personId(room.creator) ||
                        member.role === "creator";
                      const memberBusy = memberBusyId === mId;

                      return (
                        <div key={mId} className="py-4">
                          <div className="flex flex-wrap items-center gap-3">
                            <Avatar
                              name={member.user?.name || "Room member"}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">
                                {member.user?.name || "Room member"}
                                {mId === user?.id ? " (You)" : ""}
                              </p>
                              <p className="truncate text-sm text-on-surface-variant">
                                {member.user?.email || "Room member"}
                              </p>
                            </div>

                            {isCreator && !isTargetCreator ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <label
                                  className="sr-only"
                                  htmlFor={`role-${mId}`}
                                >
                                  Role for {member.user?.name || "member"}
                                </label>
                                <select
                                  id={`role-${mId}`}
                                  disabled={memberBusy}
                                  value={member.role}
                                  onChange={(event) =>
                                    handleRoleChange(mId, event.target.value)
                                  }
                                  className="min-h-[44px] rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-sm font-semibold capitalize text-on-surface outline-none focus:border-primary disabled:opacity-60"
                                >
                                  <option value="member">member</option>
                                  <option value="admin">admin</option>
                                </select>
                                <button
                                  type="button"
                                  disabled={memberBusy}
                                  onClick={() =>
                                    setConfirmRemoveMemberId(
                                      confirmRemoveMemberId === mId ? null : mId
                                    )
                                  }
                                  className="min-h-[44px] rounded-lg border border-error/40 px-3 py-2 text-sm font-semibold text-error hover:bg-error-container/40 disabled:opacity-60"
                                >
                                  Remove
                                </button>
                              </div>
                            ) : (
                              <span className="rounded-full bg-surface-container px-3 py-1 text-xs font-semibold capitalize text-on-surface-variant">
                                {member.role}
                              </span>
                            )}
                          </div>

                          {confirmRemoveMemberId === mId && (
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-error-container/30 p-3">
                              <p className="text-sm font-medium text-on-error-container">
                                Remove {member.user?.name || "this member"} from
                                the room?
                              </p>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={memberBusy}
                                  onClick={() =>
                                    setConfirmRemoveMemberId(null)
                                  }
                                  className="min-h-[44px] rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-sm font-semibold text-on-surface"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={memberBusy}
                                  onClick={() => handleRemoveMember(mId)}
                                  className="min-h-[44px] rounded-lg bg-error px-3 py-1.5 text-sm font-semibold text-on-error disabled:opacity-60"
                                >
                                  {memberBusy ? "Removing…" : "Confirm remove"}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              </section>
            )}

            {tab === "Expenses" && (
              <section className="grid grid-cols-1 gap-lg xl:grid-cols-[minmax(0,1fr)_22rem]">
                <article className="min-w-0 space-y-5 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h3 className="font-headline-md text-headline-md font-semibold">
                        Expenses
                      </h3>
                      <p className="mt-1 text-sm text-on-surface-variant">
                        {expenseTotal} matching transactions ·{" "}
                        {formatCurrency(totalSpent)} room total
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearExpenseFilters}
                      className="min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container"
                    >
                      Reset filters
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      aria-label="Search expenses"
                      value={expenseFilters.search}
                      onChange={(event) =>
                        updateExpenseFilter("search", event.target.value)
                      }
                      placeholder="Search title…"
                      className={inputClass}
                    />
                    <select
                      aria-label="Filter by category"
                      value={expenseFilters.category}
                      onChange={(event) =>
                        updateExpenseFilter("category", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="all">All categories</option>
                      {EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by payer"
                      value={expenseFilters.paidBy}
                      onChange={(event) =>
                        updateExpenseFilter("paidBy", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">All payers</option>
                      {members.map((member) => (
                        <option
                          key={personId(member.user)}
                          value={personId(member.user)}
                        >
                          {member.user?.name || "Room member"}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Minimum amount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={expenseFilters.minAmount}
                      onChange={(event) =>
                        updateExpenseFilter("minAmount", event.target.value)
                      }
                      placeholder="Min amount"
                      className={inputClass}
                    />
                    <input
                      aria-label="Maximum amount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={expenseFilters.maxAmount}
                      onChange={(event) =>
                        updateExpenseFilter("maxAmount", event.target.value)
                      }
                      placeholder="Max amount"
                      className={inputClass}
                    />
                    <select
                      aria-label="Sort expenses"
                      value={expenseFilters.sort}
                      onChange={(event) =>
                        updateExpenseFilter("sort", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="latest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                  </div>

                  {expensesLoading ? (
                    <p className="py-6 text-sm text-on-surface-variant">
                      Loading expenses…
                    </p>
                  ) : expenses.length === 0 ? (
                    <EmptyPanel
                      icon="receipt_long"
                      title="No matching expenses"
                      description="Add an expense or adjust your filters."
                    />
                  ) : (
                    <>
                      <div className="divide-y divide-surface-variant">
                        {expenses.map((expense) => (
                          <ExpenseRow
                            key={expense._id}
                            expense={expense}
                            currentUserId={user?.id}
                            detailed
                            onSelect={() => setSelectedExpenseId(expense._id)}
                          />
                        ))}
                      </div>
                      {expensePages > 1 && (
                        <nav
                          aria-label="Expenses pagination"
                          className="flex items-center justify-between gap-4 border-t border-surface-variant pt-4"
                        >
                          <button
                            type="button"
                            disabled={expensePage <= 1}
                            onClick={() =>
                              setExpensePage((p) => Math.max(1, p - 1))
                            }
                            className="min-h-[44px] rounded-xl border border-outline-variant px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-40"
                          >
                            Previous
                          </button>
                          <span className="text-sm text-on-surface-variant">
                            Page {expensePage} of {expensePages}
                          </span>
                          <button
                            type="button"
                            disabled={expensePage >= expensePages}
                            onClick={() =>
                              setExpensePage((p) =>
                                Math.min(expensePages, p + 1)
                              )
                            }
                            className="min-h-[44px] rounded-xl border border-outline-variant px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-40"
                          >
                            Next
                          </button>
                        </nav>
                      )}
                    </>
                  )}
                </article>
                <form
                  onSubmit={createExpense}
                  className="h-fit space-y-4 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm"
                >
                  <div>
                    <h3 className="font-headline-md text-headline-md font-semibold">
                      Add expense
                    </h3>
                    <p className="mt-1 text-sm text-on-surface-variant">
                      Split across all room members or choose specific
                      roommates.
                    </p>
                  </div>
                  <Field label="Description">
                    <input
                      required
                      maxLength={120}
                      value={expenseForm.title}
                      onChange={(event) =>
                        setExpenseForm({
                          ...expenseForm,
                          title: event.target.value,
                        })
                      }
                      placeholder="Groceries, rent…"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Amount">
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={expenseForm.amount}
                      onChange={(event) =>
                        setExpenseForm({
                          ...expenseForm,
                          amount: event.target.value,
                        })
                      }
                      placeholder="0.00"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Category">
                    <select
                      value={expenseForm.category}
                      onChange={(event) =>
                        setExpenseForm({
                          ...expenseForm,
                          category: event.target.value,
                        })
                      }
                      className={inputClass}
                    >
                      {EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat}>{cat}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Split type">
                    <select
                      value={expenseForm.splitType}
                      onChange={(event) =>
                        setExpenseForm({
                          ...expenseForm,
                          splitType: event.target.value,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="allRoomMember">All room members</option>
                      <option value="custom">Custom split</option>
                    </select>
                  </Field>

                  {expenseForm.splitType === "custom" && (
                    <div className="space-y-2 rounded-xl border border-outline-variant bg-surface p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                        Select roommates ({expenseForm.members.length} selected)
                      </p>
                      <div className="max-h-48 space-y-1.5 overflow-y-auto">
                        {members.map((member) => {
                          const mId = personId(member.user);
                          const checked = expenseForm.members.includes(mId);
                          return (
                            <label
                              key={mId}
                              className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-container"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCustomMember(mId)}
                                className="h-5 w-5 rounded border-outline-variant text-primary focus:ring-primary"
                              />
                              <span className="truncate font-medium text-on-surface">
                                {member.user?.name || "Room member"}
                                {mId === user?.id ? " (You)" : ""}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button disabled={busy} className={primaryButtonClass}>
                    {busy ? "Saving…" : "Add expense"}
                  </button>
                </form>
              </section>
            )}

            {tab === "Chores" && (
              <section className="grid grid-cols-1 gap-lg xl:grid-cols-[minmax(0,1fr)_20rem]">
                <article className="min-w-0 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm">
                  <div className="mb-5">
                    <h3 className="font-headline-md text-headline-md font-semibold">
                      Shared chores
                    </h3>
                    <p className="mt-1 text-sm text-on-surface-variant">
                      Keep track of what needs doing around the room.
                    </p>
                  </div>
                  {chores.length === 0 ? (
                    <EmptyPanel
                      icon="checklist"
                      title="No chores yet"
                      description="Add a chore and assign it to a roommate."
                    />
                  ) : (
                    <div className="divide-y divide-surface-variant">
                      {chores.map((chore) => (
                        <div
                          key={chore._id}
                          className="flex flex-wrap items-center gap-3 py-4"
                        >
                          <input
                            type="checkbox"
                            checked={chore.status === "Completed"}
                            onChange={() => updateChoreStatus(chore)}
                            aria-label={`Mark ${chore.title} ${chore.status === "Completed" ? "pending" : "completed"}`}
                            className="h-5 w-5 rounded border-outline-variant text-primary focus:ring-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`break-words font-semibold ${chore.status === "Completed" ? "text-on-surface-variant line-through" : ""}`}
                            >
                              {chore.title}
                            </p>
                            <p className="mt-1 text-sm text-on-surface-variant">
                              {chore.assignedTo?.name || "Unassigned"} · Due{" "}
                              {formatDate(chore.dueDate)}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${chore.status === "Completed" ? "bg-primary/10 text-primary" : "bg-secondary-container/30 text-secondary"}`}
                          >
                            {chore.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeChore(chore._id)}
                            aria-label={`Delete ${chore.title}`}
                            className="min-h-[44px] min-w-[44px] rounded-lg p-2 text-on-surface-variant hover:bg-error-container hover:text-error"
                          >
                            <span className="material-symbols-outlined">
                              delete
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
                <form
                  onSubmit={createChore}
                  className="h-fit space-y-4 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-lg shadow-sm"
                >
                  <div>
                    <h3 className="font-headline-md text-headline-md font-semibold">
                      Add chore
                    </h3>
                    <p className="mt-1 text-sm text-on-surface-variant">
                      Assign a task and set an optional due date.
                    </p>
                  </div>
                  <Field label="Chore">
                    <input
                      required
                      maxLength={120}
                      value={choreForm.title}
                      onChange={(event) =>
                        setChoreForm({
                          ...choreForm,
                          title: event.target.value,
                        })
                      }
                      placeholder="Take out the recycling"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Assign to">
                    <select
                      value={choreForm.assignedTo}
                      onChange={(event) =>
                        setChoreForm({
                          ...choreForm,
                          assignedTo: event.target.value,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="">Unassigned</option>
                      {members.map((member) => (
                        <option
                          key={personId(member.user)}
                          value={personId(member.user)}
                        >
                          {member.user?.name || "Room member"}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Due date">
                    <input
                      type="date"
                      value={choreForm.dueDate}
                      onChange={(event) =>
                        setChoreForm({
                          ...choreForm,
                          dueDate: event.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </Field>
                  <button disabled={busy} className={primaryButtonClass}>
                    {busy ? "Saving…" : "Add chore"}
                  </button>
                </form>
              </section>
            )}
          </>
        )}
      </div>

      <RoomSettingsModal
        open={settingsOpen}
        room={room}
        onClose={() => setSettingsOpen(false)}
        onRenamed={async (newName) => {
          setRoom((prev) => (prev ? { ...prev, name: newName } : prev));
          setMessage("Room renamed.");
        }}
        onDeleted={async () => {
          navigate("/my-rooms", { replace: true });
        }}
      />

      <ExpenseDetailModal
        open={Boolean(selectedExpenseId)}
        roomId={roomId}
        transactionId={selectedExpenseId}
        members={members}
        currentUserId={user?.id}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onClose={() => setSelectedExpenseId(null)}
        onUpdated={async () => {
          await Promise.all([
            loadAllExpensesSummary(),
            loadFilteredExpenses(),
          ]);
        }}
      />
    </div>
  );
}

const inputClass =
  "min-h-[44px] w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 text-on-surface outline-none focus:border-primary";
const primaryButtonClass =
  "min-h-[44px] w-full rounded-xl bg-primary px-4 py-3 font-semibold text-on-primary hover:bg-surface-tint disabled:opacity-60";

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-on-surface">
      {label}
      {children}
    </label>
  );
}

function Avatar({ name }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
      {initials}
    </div>
  );
}

function EmptyPanel({ icon, title, description }) {
  return (
    <div className="rounded-xl border border-dashed border-outline-variant px-5 py-12 text-center">
      <span className="material-symbols-outlined text-4xl text-primary">
        {icon}
      </span>
      <h4 className="mt-3 font-semibold">{title}</h4>
      <p className="mt-1 text-sm text-on-surface-variant">{description}</p>
    </div>
  );
}

function ExpenseRow({ expense, currentUserId, detailed = false, onSelect }) {
  const payerId = personId(expense.paidBy);
  const isPayer = Boolean(currentUserId) && payerId === currentUserId;
  const unsettledSplits = (expense.splitAmong ?? []).filter(
    (split) => personId(split.userId) !== payerId && split.status !== "Paid"
  );
  const totalDueCents = unsettledSplits.reduce(
    (sum, split) =>
      sum +
      Math.max(
        0,
        Math.round(Number(split.debtAmount || 0) * 100) -
          Math.round(Number(split.paidAmount || 0) * 100)
      ),
    0
  );
  const mySplit = (expense.splitAmong ?? []).find(
    (split) => personId(split.userId) === currentUserId
  );
  const myDueCents = mySplit
    ? Math.max(
        0,
        Math.round(Number(mySplit.debtAmount || 0) * 100) -
          Math.round(Number(mySplit.paidAmount || 0) * 100)
      )
    : 0;

  const isSettled = unsettledSplits.length === 0;
  let statusLabel = "Settled";
  let statusClass = "bg-primary/10 text-primary";
  if (!isSettled) {
    if (isPayer) {
      statusLabel = `${formatCurrency(totalDueCents / 100)} to collect`;
      statusClass = "bg-secondary-container/50 text-secondary";
    } else if (myDueCents > 0) {
      statusLabel = `You owe ${formatCurrency(myDueCents / 100)}`;
      statusClass = "bg-error-container/50 text-error";
    } else {
      statusLabel = "Pending";
      statusClass = "bg-surface-container text-on-surface-variant";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg px-2 py-4 transition-colors hover:bg-surface-container/50">
      <button
        type="button"
        onClick={onSelect}
        className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-container text-primary">
          <span className="material-symbols-outlined">payments</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold">{expense.title}</p>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass}`}
            >
              {statusLabel}
            </span>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">
            Paid by {expense.paidBy?.name || "Room member"}
            {detailed
              ? ` · ${expense.category || "General"} · ${formatDate(expense.createdAt)}`
              : ""}
          </p>
          {detailed && (
            <p className="mt-1 text-xs text-on-surface-variant">
              {expense.splitAmong?.length || 0} members ·{" "}
              {expense.splitAmong
                ?.map((split) => split.userId?.name || "Member")
                .join(", ")}
            </p>
          )}
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-3">
        <p className="font-semibold">{formatCurrency(expense.amount)}</p>
        {!isSettled && isPayer ? (
          <button
            type="button"
            onClick={onSelect}
            className="min-h-[44px] rounded-xl bg-primary/10 px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary/20"
          >
            Settle
          </button>
        ) : (
          <button
            type="button"
            onClick={onSelect}
            className="min-h-[44px] rounded-xl border border-outline-variant px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container"
          >
            Details
          </button>
        )}
      </div>
    </div>
  );
}

export default RoomDetailsPage;
