import type { AppEvents } from '@advancedfrontend/contracts';
import { Tooltip } from '@advancedfrontend/ui';
import './styles.css';

type DeactivatedPayload = AppEvents['user:deactivated'];

function describeDeactivation(payload: DeactivatedPayload) {
  return `${payload.userName} was deactivated by ${payload.by}`;
}

export function Root() {
  const preview = describeDeactivation({ userId: '1', userName: 'Jane Doe', by: 'Admin' });
  return (
    <div className="mfRoot">
      <h1>Orders</h1>
      <p>Order Management microfrontend — Team B.</p>
      <Tooltip label={preview}>
        <span className="orders-hint">Hover to preview an event payload</span>
      </Tooltip>
    </div>
  );
}
