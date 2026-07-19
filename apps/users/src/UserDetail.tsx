import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@advancedfrontend/auth-session';
import { Button } from '@advancedfrontend/ui';
import { activateUser, deactivateUser, fetchUser, setUserRole } from './api';
import { emitUserDeactivated } from './events';
import type { Role } from '@advancedfrontend/contracts';
import styles from './UsersTable.module.css';

export function UserDetail() {
  const { id } = useParams<{ id: string }>();
  const { user: sessionUser } = useSession();
  const isAdmin = sessionUser?.roles.includes('admin') ?? false;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['users', 'detail', id],
    queryFn: () => fetchUser(id as string),
    enabled: !!id,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['users'] });
  };
  const activate = useMutation({ mutationFn: activateUser, onSuccess: invalidate });
  const deactivate = useMutation({
    mutationFn: deactivateUser,
    onSuccess: (updatedUser) => {
      invalidate();
      emitUserDeactivated(updatedUser, sessionUser);
    },
  });
  const changeRole = useMutation({
    mutationFn: (role: Role) => setUserRole(id as string, role),
    onSuccess: invalidate,
  });

  if (query.isLoading) {
    return <p>Loading…</p>;
  }
  if (!query.data) {
    return <p>User not found.</p>;
  }

  const record = query.data;

  return (
    <div>
      <p>
        <Link to="..">&larr; Back to users</Link>
      </p>
      <h2>{record.name}</h2>
      <p>{record.email}</p>
      <p>Role: {record.role}</p>
      <p>Status: {record.status}</p>
      {isAdmin && (
        <div className={styles.detailActions}>
          {record.status === 'active' ? (
            <Button onClick={() => deactivate.mutate(record.id)}>Deactivate</Button>
          ) : (
            <Button onClick={() => activate.mutate(record.id)}>Activate</Button>
          )}
          <select value={record.role} onChange={(e) => changeRole.mutate(e.target.value as Role)}>
            <option value="admin">admin</option>
            <option value="viewer">viewer</option>
          </select>
        </div>
      )}
    </div>
  );
}
