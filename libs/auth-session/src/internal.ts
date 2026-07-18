import type { User } from '@advancedfrontend/contracts';
import { setUser } from './state';

// Write API. Only the shell imports this module — microfrontends never
// reference '@advancedfrontend/auth-session/internal' in their own source, so this
// never ships in their bundles (RFC §7).
export function _setSession(user: User | null) {
  setUser(user);
}
