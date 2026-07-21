import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    createColumnHelper,
    flexRender,
    getCoreRowModel,
    useReactTable,
    type ColumnDef,
} from "@tanstack/react-table";
import { Link } from "react-router-dom";
import { useSession } from "@advancedfrontend/auth-session";
import { Button } from "@advancedfrontend/ui";
import { useOrdersFilters } from "./store";
import { cancelOrder, fetchOrders, refundOrder } from "./api";
import type { OrderRecord } from "./mocks/handlers";
import styles from "./OrdersTable.module.css";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<OrderRecord>();

export function OrdersTable() {
    const { user } = useSession();
    const isAdmin = user?.roles.includes("admin") ?? false;
    const { search, status, page, setSearch, setStatus, setPage } =
        useOrdersFilters();
    const queryClient = useQueryClient();

    const query = useQuery({
        queryKey: ["orders", { search, status, page }],
        queryFn: () =>
            fetchOrders({ search, status, page, pageSize: PAGE_SIZE }),
    });

    const invalidate = () =>
        queryClient.invalidateQueries({ queryKey: ["orders"] });
    const refund = useMutation({
        mutationFn: refundOrder,
        onSuccess: invalidate,
    });
    const cancel = useMutation({
        mutationFn: cancelOrder,
        onSuccess: invalidate,
    });

    const columns = useMemo(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- `unknown` here breaks Module Federation's DTS generation for this exposed component (see docs/logs.md)
        const base: ColumnDef<OrderRecord, any>[] = [
            columnHelper.accessor("id", {
                header: "Order",
                cell: (info) => (
                    <Link to={info.getValue()}>#{info.getValue()}</Link>
                ),
            }),
            columnHelper.accessor("userName", { header: "Customer" }),
            columnHelper.accessor("amount", {
                header: "Amount",
                cell: (info) => `$${info.getValue().toFixed(2)}`,
            }),
            columnHelper.accessor("status", { header: "Status" }),
        ];
        if (isAdmin) {
            base.push(
                columnHelper.display({
                    id: "actions",
                    header: "Actions",
                    cell: (info) => {
                        const row = info.row.original;
                        if (
                            row.status !== "pending" &&
                            row.status !== "completed"
                        ) {
                            return null;
                        }
                        return (
                            <>
                                <Button onClick={() => refund.mutate(row.id)}>
                                    Refund
                                </Button>{" "}
                                <Button onClick={() => cancel.mutate(row.id)}>
                                    Cancel
                                </Button>
                            </>
                        );
                    },
                }),
            );
        }
        return base;
    }, [isAdmin, refund, cancel]);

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
                    placeholder="Search by customer or order id"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <select
                    value={status}
                    onChange={(e) =>
                        setStatus(
                            e.target.value as
                                | "all"
                                | "pending"
                                | "completed"
                                | "refunded"
                                | "cancelled",
                        )
                    }
                >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="refunded">Refunded</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>
            {query.isLoading ? (
                <p>Loading orders…</p>
            ) : (
                <>
                    <table className={styles.table}>
                        <thead>
                            {table.getHeaderGroups().map((headerGroup) => (
                                <tr key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => (
                                        <th key={header.id}>
                                            {flexRender(
                                                header.column.columnDef.header,
                                                header.getContext(),
                                            )}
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
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext(),
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div className={styles.pagination}>
                        <button
                            disabled={page === 0}
                            onClick={() => setPage(page - 1)}
                        >
                            Previous
                        </button>
                        <span>
                            Page {page + 1} of {pageCount}
                        </span>
                        <button
                            disabled={page + 1 >= pageCount}
                            onClick={() => setPage(page + 1)}
                        >
                            Next
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
