import type { ReactNode } from 'react';
import * as RadixTooltip from '@radix-ui/react-tooltip';
import './Tooltip.css';

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <RadixTooltip.Provider delayDuration={200}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content className="uikit-tooltip" sideOffset={6}>
            {label}
            <RadixTooltip.Arrow className="uikit-tooltip-arrow" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
