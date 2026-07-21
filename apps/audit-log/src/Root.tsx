import { useSyncExternalStore } from 'react';
import { getEntries, subscribe } from './store';
import styles from './Root.module.css';

// Team C doesn't import users, orders, or the shell — it only listens on
// the shared event bus (RFC §10). This is the whole point of step 10:
// a brand-new team plugs into existing events with zero changes anywhere
// else in the codebase. The actual listening happens in ./store at module
// scope, not here — see the comment there for why.
export function Root() {
  const entries = useSyncExternalStore(subscribe, getEntries);

  return (
    <div className={styles.root}>
      <h1>Audit Log</h1>
      {entries.length === 0 ? (
        <p>No events yet. Deactivate a user in Users to see one appear here.</p>
      ) : (
        <ul className={styles.list}>
          {entries.map((entry) => (
            <li key={entry.id} className={styles.item}>
              <span className={styles.time}>{entry.at}</span> {entry.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
