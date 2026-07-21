import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { Link } from 'react-router-dom';
import { useSession } from '@advancedfrontend/auth-session';
import { Button } from '@advancedfrontend/ui';
import { useUsersFilters } from './store';
import { activateUser, deactivateUser, fetchUsers } from './api';
import { emitUserDeactivated } from './events';
import type { UserRecord } from './mocks/handlers';
import styles from './UsersTable.module.css';

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<UserRecord>();

export function UsersTable() {
  const { user: sessionUser } = useSession();
  const isAdmin = sessionUser?.roles.includes('admin') ?? false;
  const { search, status, page, setSearch, setStatus, setPage } = useUsersFilters();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['users', { search, status, page }],
    queryFn: () => fetchUsers({ search, status, page, pageSize: PAGE_SIZE }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['users'] });
  const activate = useMutation({ mutationFn: activateUser, onSuccess: invalidate });
  const deactivate = useMutation({
    mutationFn: deactivateUser,
    onSuccess: (updatedUser) => {
      invalidate();
      emitUserDeactivated(updatedUser, sessionUser);
    },
  });

  const columns = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- `unknown` here breaks Module Federation's DTS generation for this exposed component (see docs/logs.md)
    const base: ColumnDef<UserRecord, any>[] = [
      columnHelper.accessor('name', {
        header: 'Name',
        cell: (info) => <Link to={info.row.original.id}>{info.getValue()}</Link>,
      }),
      columnHelper.accessor('email', { header: 'Email' }),
      columnHelper.accessor('role', { header: 'Role' }),
      columnHelper.accessor('status', { header: 'Status' }),
    ];
    if (isAdmin) {
      base.push(
        columnHelper.display({
          id: 'actions',
          header: 'Actions',
          cell: (info) => {
            const row = info.row.original;
            return row.status === 'active' ? (
              <Button onClick={() => deactivate.mutate(row.id)}>Deactivate</Button>
            ) : (
              <Button onClick={() => activate.mutate(row.id)}>Activate</Button>
            );
          },
        }),
      );
    }
    return base;
  }, [isAdmin, activate, deactivate]);

  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const table = useReactTable({
    data: query.data?.items ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount,
  });

  return (
    <div>
      <div className={styles.toolbar}>
        <input
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as 'all' | 'active' | 'inactive')}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
      {query.isLoading ? (
        <p>Loading users…</p>
      ) : (
        <>
          <table className={styles.table}>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className={styles.pagination}>
            <button disabled={page === 0} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span>
              Page {page + 1} of {pageCount}
            </span>
            <button disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
