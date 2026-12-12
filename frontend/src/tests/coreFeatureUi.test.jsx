import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import MyRoomsPage from "../pages/MyRoomsPage/MyRoomsPage";
import RoomDetailsPage from "../pages/RoomDetailsPage/RoomDetailsPage";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

vi.mock("../api/axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockRoom = {
  _id: "room-1",
  name: "Greenview Flat",
  roomCode: "GV123456",
  creator: "user-1",
  createdAt: "2026-12-01T00:00:00.000Z",
  members: [
    {
      user: { _id: "user-1", name: "Alice", email: "alice@example.com" },
      role: "creator",
    },
    {
      user: { _id: "user-2", name: "Bob", email: "bob@example.com" },
      role: "member",
    },
  ],
};

const mockTransactions = [
  {
    _id: "tx-1",
    title: "Internet Bill",
    amount: 1000,
    category: "Utilities",
    paidBy: { _id: "user-1", name: "Alice" },
    createdAt: "2026-12-02T00:00:00.000Z",
    splitAmong: [
      {
        userId: { _id: "user-1", name: "Alice" },
        debtAmount: 500,
        paidAmount: 500,
        status: "Paid",
      },
      {
        userId: { _id: "user-2", name: "Bob" },
        debtAmount: 500,
        paidAmount: 100,
        status: "Partial",
      },
    ],
  },
];

describe("Phase 4 — Core Feature UI Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuth.mockReturnValue({
      user: { id: "user-1", name: "Alice" },
      isAuthenticated: true,
      loading: false,
    });
  });

  it("MyRoomsPage supports Create/Join modals, sort, and pagination via GET /room", async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          rooms: [mockRoom],
          totalRooms: 12,
          numOfPages: 2,
        },
      },
    });

    render(
      <MemoryRouter>
        <MyRoomsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Greenview Flat")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /create room/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close dialog/i }));

    fireEvent.change(screen.getByLabelText("Sort rooms"), {
      target: { value: "a-z" },
    });
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        "/room",
        expect.objectContaining({
          params: expect.objectContaining({ sort: "a-z", page: 1 }),
        })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        "/room",
        expect.objectContaining({
          params: expect.objectContaining({ page: 2 }),
        })
      );
    });
  });

  it("RoomDetailsPage shows member debt summary, member controls, custom splits, and settle up", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/room/room-1") {
        return Promise.resolve({ data: { data: mockRoom } });
      }
      if (url === "/transaction/room-1") {
        return Promise.resolve({
          data: {
            data: {
              transactions: mockTransactions,
              totaltransactionss: 1,
              numOfPages: 1,
            },
          },
        });
      }
      if (url === "/transaction/room-1/tx-1") {
        return Promise.resolve({
          data: {
            data: {
              ...mockTransactions[0],
              paidBy: "user-1",
              splitAmong: [
                {
                  userId: "user-1",
                  debtAmount: 500,
                  paidAmount: 500,
                  status: "Paid",
                },
                {
                  userId: "user-2",
                  debtAmount: 500,
                  paidAmount: 100,
                  status: "Partial",
                },
              ],
            },
          },
        });
      }
      if (url === "/chore/room-1") {
        return Promise.resolve({ data: { data: { chores: [] } } });
      }
      return Promise.resolve({ data: { data: {} } });
    });

    api.patch.mockResolvedValue({ data: { success: true } });

    render(
      <MemoryRouter initialEntries={["/rooms/room-1"]}>
        <Routes>
          <Route path="/rooms/:roomId" element={<RoomDetailsPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText("Greenview Flat")).toBeInTheDocument();
    expect(screen.getByText("Member balances")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /room settings/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^settle$/i })).toBeInTheDocument();

    // Open expense detail modal via Settle button on the expense row
    fireEvent.click(screen.getByRole("button", { name: /^settle$/i }));
    expect(await screen.findByText("Split breakdown (2 members)")).toBeInTheDocument();
    expect(screen.getByText("Paid")).toBeInTheDocument();
    expect(screen.getByText("Partial")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /settle up/i }));
    expect(await screen.findByText("Settle up with Bob")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /record payment/i }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        "/transaction/room-1/tx-1/payment/user-2",
        { payment: 400 }
      );
    });

    // Close detail modal and test Members tab role dropdown
    fireEvent.click(screen.getByRole("button", { name: /close expense details/i }));
    fireEvent.click(screen.getByRole("button", { name: "Members" }));
    const roleSelect = screen.getByLabelText("Role for Bob");
    fireEvent.change(roleSelect, { target: { value: "admin" } });
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith("/room/room-1/member/user-2", {
        role: "admin",
      });
    });

    // Test Expenses tab custom split checkboxes
    fireEvent.click(screen.getByRole("button", { name: "Expenses" }));
    fireEvent.change(screen.getByLabelText("Split type"), {
      target: { value: "custom" },
    });
    expect(screen.getByText(/select roommates/i)).toBeInTheDocument();
  });
});

