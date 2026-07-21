import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Routes } from 'react-router-dom';
import { UsersTable } from './UsersTable';
import { UserDetail } from './UserDetail';
import styles from './Root.module.css';

const queryClient = new QueryClient();

export function Root() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className={styles.root}>
        <h1>Users</h1>
        <Routes>
          <Route index element={<UsersTable />} />
          <Route path=":id" element={<UserDetail />} />
        </Routes>
      </div>
    </QueryClientProvider>
  );
}
