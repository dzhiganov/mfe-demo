import { useSession } from '@advancedfrontend/auth-session';
import { Button } from '@advancedfrontend/ui';
import './styles.css';

export function Root() {
  const { user } = useSession();
  return (
    <div className="mfRoot">
      <h1>Users</h1>
      <p>User Management microfrontend — Team A.</p>
      <p>Signed in as: {user ? user.name : 'nobody yet'}</p>
      <Button onClick={() => alert('Users action button clicked')}>Do something</Button>
    </div>
  );
}
