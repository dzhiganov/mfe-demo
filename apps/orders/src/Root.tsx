import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Routes } from "react-router-dom";
import { OrdersTable } from "./OrdersTable";
import { OrderDetail } from "./OrderDetail";
import "./styles.css";

const queryClient = new QueryClient();

export function Root() {
    return (
        <QueryClientProvider client={queryClient}>
            <div className="mfRoot">
                <h1>Orders</h1>
                <Routes>
                    <Route index element={<OrdersTable />} />
                    <Route path=":id" element={<OrderDetail />} />
                </Routes>
            </div>
        </QueryClientProvider>
    );
}
