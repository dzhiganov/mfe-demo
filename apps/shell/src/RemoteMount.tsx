import { lazy, Suspense, type ComponentType } from "react";
import { loadRemote } from "@module-federation/runtime";

const remoteComponentCache = new Map<string, ReturnType<typeof lazy>>();

function getRemoteComponent(remoteName: string) {
    let Component = remoteComponentCache.get(remoteName);
    if (!Component) {
        Component = lazy(async () => {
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
        remoteComponentCache.set(remoteName, Component);
    }
    return Component;
}

export function RemoteMount({ remoteName }: { remoteName: string }) {
    const Component = getRemoteComponent(remoteName);
    return (
        <Suspense fallback={<p>Loading {remoteName}…</p>}>
            <Component />
        </Suspense>
    );
}
