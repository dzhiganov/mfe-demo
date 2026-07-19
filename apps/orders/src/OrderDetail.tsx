import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@advancedfrontend/auth-session";
import { Button } from "@advancedfrontend/ui";
import { cancelOrder, fetchOrder, refundOrder } from "./api";
import styles from "./OrdersTable.module.css";

export function OrderDetail() {
    const { id } = useParams<{ id: string }>();
    const { user } = useSession();
    const isAdmin = user?.roles.includes("admin") ?? false;
    const queryClient = useQueryClient();

    const query = useQuery({
        queryKey: ["orders", "detail", id],
        queryFn: () => fetchOrder(id as string),
        enabled: !!id,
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

    if (query.isLoading) {
        return <p>Loading…</p>;
    }
    if (!query.data) {
        return <p>Order not found.</p>;
    }

    const record = query.data;
    const canAct = record.status === "pending" || record.status === "completed";

    return (
        <div>
            <p>
                <Link to="..">&larr; Back to orders</Link>
            </p>
            <h2>Order #{record.id}</h2>
            <p>Customer: {record.userName}</p>
            <p>Amount: ${record.amount.toFixed(2)}</p>
            <p>Status: {record.status}</p>
            {isAdmin && canAct && (
                <div className={styles.detailActions}>
                    <Button onClick={() => refund.mutate(record.id)}>
                        Refund
                    </Button>
                    <Button onClick={() => cancel.mutate(record.id)}>
                        Cancel
                    </Button>
                </div>
            )}
        </div>
    );
}
