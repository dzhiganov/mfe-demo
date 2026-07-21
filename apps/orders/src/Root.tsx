import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Routes } from "react-router-dom";
import { on } from "@advancedfrontend/contracts";
import { OrdersTable } from "./OrdersTable";
import { OrderDetail } from "./OrderDetail";
import styles from "./Root.module.css";

const queryClient = new QueryClient();

// Registered once, for as long as this module stays loaded on the page —
// not tied to whether the Orders screen happens to be mounted right now.
// Someone could deactivate a user from the Users screen without ever
// having opened Orders yet this session; the cache should still be fresh
// by the time they do (RFC §10). Team B doesn't import anything from
// Team A here — it just reacts to an event it happens to be listening for.
on("user:deactivated", () => {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
});

export function Root() {
    const [banner, setBanner] = useState<string | null>(null);

    // The banner is just a transient UI affordance, so it's fine for this
    // one to only fire while the Orders screen is actually on screen.
    useEffect(() => {
        return on("user:deactivated", ({ userName }) => {
            setBanner(`Refreshed orders because ${userName} was deactivated`);
        });
    }, []);

    return (
        <QueryClientProvider client={queryClient}>
            <div className={styles.root}>
                <h1>Orders</h1>
                {banner && (
                    <p className={styles.eventBanner} onClick={() => setBanner(null)}>
                        {banner}
                    </p>
                )}
                <Routes>
                    <Route index element={<OrdersTable />} />
                    <Route path=":id" element={<OrderDetail />} />
                </Routes>
            </div>
        </QueryClientProvider>
    );
}
