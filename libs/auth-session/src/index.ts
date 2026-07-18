import { useSyncExternalStore } from 'react';
import { getUser, subscribe } from './state';

// Read-only API. This entry is what gets shared with microfrontends —
// there is no export here that can reach the token (RFC §7).
export function useSession() {
  const user = useSyncExternalStore(subscribe, getUser);
  return { user, isAuthenticated: user !== null };
}

export const session = {
  getUser,
  subscribe,
};
