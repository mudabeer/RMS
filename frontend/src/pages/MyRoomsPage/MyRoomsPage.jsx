import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import RoomActionModals from "../../components/Room/RoomActionModals";

const ROOMS_PER_PAGE = 9;

function MyRoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [totalRooms, setTotalRooms] = useState(0);
  const [numOfPages, setNumOfPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("latest");
  const [copiedRoomId, setCopiedRoomId] = useState(null);
  const [modalMode, setModalMode] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        limit: ROOMS_PER_PAGE,
        sort,
      };
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }
      const response = await api.get("/room", { params });
      const data = response.data?.data ?? {};
      setRooms(data.rooms ?? []);
      setTotalRooms(data.totalRooms ?? 0);
      setNumOfPages(Math.max(1, data.numOfPages || 1));
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg || "Unable to load your rooms."
      );
    } finally {
      setLoading(false);
    }
  }, [page, sort, debouncedSearch]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const handleSortChange = (event) => {
    setSort(event.target.value);
    setPage(1);
  };

  const copyInviteCode = async (room) => {
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopiedRoomId(room._id);
      window.setTimeout(() => setCopiedRoomId(null), 1800);
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  };

  return (
    <div className="bg-background p-container-margin md:p-xl">
      <section className="mx-auto w-full max-w-[1200px] space-y-xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-display font-bold text-on-surface">
              Your shared spaces
            </h2>
            <p className="mt-2 text-on-surface-variant">
              Browse your rooms, find an invite code, or create a new space.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setModalMode("join")}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-semibold text-primary hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-xl">key</span>
              Join room
            </button>
            <button
              type="button"
              onClick={() => setModalMode("create")}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-semibold text-on-primary hover:bg-surface-tint"
            >
              <span className="material-symbols-outlined text-xl">add</span>
              Create room
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="room-search">
            Search rooms
          </label>
          <input
            id="room-search"
            value={search}
            onChange={handleSearchChange}
            placeholder="Search rooms"
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 outline-none focus:border-primary"
          />
          <label className="sr-only" htmlFor="room-sort">
            Sort rooms
          </label>
          <select
            id="room-sort"
            value={sort}
            onChange={handleSortChange}
            className="min-h-[44px] rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 outline-none focus:border-primary"
          >
            <option value="latest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="a-z">Name A–Z</option>
            <option value="z-a">Name Z–A</option>
          </select>
        </div>

        {loading ? (
          <p className="text-on-surface-variant">Loading your rooms…</p>
        ) : null}
        {error ? (
          <p role="alert" className="text-error">
            {error}
          </p>
        ) : null}
        {!loading && !error && rooms.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-outline-variant bg-surface-container-lowest px-6 py-14 text-center">
            <span className="material-symbols-outlined text-4xl text-primary">
              holiday_village
            </span>
            <h3 className="mt-3 font-headline-md text-headline-md font-semibold">
              {debouncedSearch
                ? "No matching rooms"
                : "You haven't joined any rooms yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-[28rem] text-on-surface-variant">
              {debouncedSearch
                ? "Try adjusting your search query or sorting."
                : "Create a shared space or join one with an invite code to get started."}
            </p>
            {!debouncedSearch && (
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setModalMode("create")}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary hover:bg-surface-tint"
                >
                  Create a room
                </button>
                <button
                  type="button"
                  onClick={() => setModalMode("join")}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-outline-variant px-5 py-3 font-semibold text-primary hover:bg-surface-container"
                >
                  Join with code
                </button>
              </div>
            )}
          </div>
        )}

        {!loading && rooms.length > 0 && (
          <>
            <p className="text-sm text-on-surface-variant">
              Showing {rooms.length} of {totalRooms} rooms
            </p>
            <div className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-3">
              {rooms.map((room) => (
                <article
                  key={room._id}
                  className="flex min-w-0 flex-col rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-lg shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <span className="material-symbols-outlined">
                        apartment
                      </span>
                    </div>
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      Active
                    </span>
                  </div>
                  <h3 className="mt-4 truncate font-headline-md text-headline-md font-semibold">
                    {room.name}
                  </h3>
                  <p className="mt-2 text-sm text-on-surface-variant">
                    {room.members?.length ?? 0} members
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-surface-variant pt-4">
                    <span className="min-w-0 truncate font-mono text-sm text-on-surface-variant">
                      Code: {room.roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyInviteCode(room)}
                      className="min-h-[44px] shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-surface-container"
                    >
                      {copiedRoomId === room._id ? "Copied" : "Copy code"}
                    </button>
                  </div>
                  <Link
                    to={`/rooms/${room._id}`}
                    className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-on-primary hover:bg-surface-tint"
                  >
                    Open room{" "}
                    <span className="material-symbols-outlined text-lg">
                      arrow_forward
                    </span>
                  </Link>
                </article>
              ))}
            </div>

            {numOfPages > 1 && (
              <nav
                aria-label="Rooms pagination"
                className="flex items-center justify-between gap-4 border-t border-surface-variant pt-4"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-lg">
                    chevron_left
                  </span>
                  Previous
                </button>
                <span className="text-sm font-medium text-on-surface-variant">
                  Page {page} of {numOfPages}
                </span>
                <button
                  type="button"
                  disabled={page >= numOfPages}
                  onClick={() =>
                    setPage((prev) => Math.min(numOfPages, prev + 1))
                  }
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-40"
                >
                  Next
                  <span className="material-symbols-outlined text-lg">
                    chevron_right
                  </span>
                </button>
              </nav>
            )}
          </>
        )}
      </section>

      <RoomActionModals
        mode={modalMode}
        onClose={() => setModalMode(null)}
        onSuccess={() => {
          setPage(1);
          return fetchRooms();
        }}
      />
    </div>
  );
}

export default MyRoomsPage;
