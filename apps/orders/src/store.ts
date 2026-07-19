import { create } from "zustand";

type StatusFilter = "all" | "pending" | "completed" | "refunded" | "cancelled";

type OrdersFilterState = {
    search: string;
    status: StatusFilter;
    page: number;
    setSearch: (search: string) => void;
    setStatus: (status: StatusFilter) => void;
    setPage: (page: number) => void;
};

export const useOrdersFilters = create<OrdersFilterState>((set) => ({
    search: "",
    status: "all",
    page: 0,
    setSearch: (search) => set({ search, page: 0 }),
    setStatus: (status) => set({ status, page: 0 }),
    setPage: (page) => set({ page }),
}));
