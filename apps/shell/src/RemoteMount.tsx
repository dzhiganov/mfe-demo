import { lazy, Suspense, useState, type ComponentType } from "react";
import { loadRemote } from "@module-federation/runtime";
import { MicrofrontendErrorBoundary } from "./MicrofrontendErrorBoundary";

const remoteComponentCache = new Map<string, ReturnType<typeof lazy>>();

function createRemoteComponent(remoteName: string) {
    return lazy(async () => {
        const mod = await loadRemote<{ Root: ComponentType }>(
            `${remoteName}/Root`,
        );
        if (!mod) {
            throw new Error(
                `Remote "${remoteName}" did not return a module`,
            );
        }
        return { default: mod.Root };
    });
}

function getRemoteComponent(remoteName: string) {
    let Component = remoteComponentCache.get(remoteName);
    if (!Component) {
        Component = createRemoteComponent(remoteName);
        remoteComponentCache.set(remoteName, Component);
    }
    return Component;
}

export function RemoteMount({ remoteName }: { remoteName: string }) {
    // Bumping this forces a full remount of the boundary below: a fresh
    // error-boundary state and a fresh lazy import, so "Retry" actually
    // retries instead of replaying the same failed promise.
    const [attempt, setAttempt] = useState(0);
    const Component = getRemoteComponent(remoteName);

    const retry = () => {
        remoteComponentCache.delete(remoteName);
        // Clearing our own cache and remounting isn't enough on its own:
        // Module Federation's runtime keeps its own separate, global
        // record of remote-entry script loads on
        // window.__GLOBAL_LOADING_REMOTE_ENTRY__ (keyed "name:entryUrl"),
        // and a failed load stays cached there — loadRemote() would just
        // return the same rejected promise again without this. It's an
        // internal/undocumented global, not part of the public API, so
        // this only touches keys for the one remote that's retrying.
        const globalLoading = (window as unknown as Record<string, Record<string, unknown>>)
            .__GLOBAL_LOADING_REMOTE_ENTRY__;
        if (globalLoading) {
            Object.keys(globalLoading)
                .filter((key) => key.startsWith(`${remoteName}:`))
                .forEach((key) => delete globalLoading[key]);
        }
        setAttempt((a) => a + 1);
    };

    return (
        <MicrofrontendErrorBoundary
            // `remoteName` in the key matters, not just `attempt`: two
            // <Route>s that both render <RemoteMount> sit in the same
            // spot in the tree from React's point of view, so switching
            // from a broken remote to a working one is a prop change on
            // the *same* component instance, not an unmount — without
            // `remoteName` here, a previous remote's error state (and
            // this component's own `attempt` state) would carry over and
            // keep showing the old fallback for the new route.
            key={`${remoteName}-${attempt}`}
            name={remoteName}
            onRetry={retry}
        >
            <Suspense fallback={<p>Loading {remoteName}…</p>}>
                <Component />
            </Suspense>
        </MicrofrontendErrorBoundary>
    );
}
