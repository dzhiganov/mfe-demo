import { create } from 'zustand';

type StatusFilter = 'all' | 'active' | 'inactive';

type UsersFilterState = {
  search: string;
  status: StatusFilter;
  page: number;
  setSearch: (search: string) => void;
  setStatus: (status: StatusFilter) => void;
  setPage: (page: number) => void;
};

// Internal-only UI state (table filters/pagination) — never shared outside
// this microfrontend (RFC §9).
export const useUsersFilters = create<UsersFilterState>((set) => ({
  search: '',
  status: 'all',
  page: 0,
  setSearch: (search) => set({ search, page: 0 }),
  setStatus: (status) => set({ status, page: 0 }),
  setPage: (page) => set({ page }),
}));
