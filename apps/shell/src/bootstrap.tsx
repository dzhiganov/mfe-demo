import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerRemotes, loadRemote } from "@module-federation/runtime";
import type { RequestHandler } from "msw";
import { App } from "./App";
import { fetchManifest } from "./manifest";
import { restoreSession } from "./auth/login";
import { createWorker } from "./mocks/browser";
import "@advancedfrontend/ui/tokens.css";
import "./styles.css";

async function main() {
    const container = document.getElementById("root");
    if (!container) {
        throw new Error("Root container #root not found");
    }

    const manifest = await fetchManifest();
    registerRemotes(
        manifest.microfrontends.map((mf) => ({
            name: mf.name,
            entry: mf.entry,
        })),
    );

    // A microfrontend that fails to load must not take the rest of the
    // app down with it (RFC §12) — including at startup, before anything
    // has even rendered yet. Promise.allSettled (not Promise.all) means
    // one broken entry in the manifest only loses that microfrontend's
    // mock handlers, not the shell's ability to boot at all.
    const remoteHandlerResults = await Promise.allSettled(
        manifest.microfrontends.map(async (mf) => {
            const mod = await loadRemote<{ handlers: RequestHandler[] }>(
                `${mf.name}/mockHandlers`,
            );
            return mod?.handlers ?? [];
        }),
    );
    const remoteHandlerLists = remoteHandlerResults.map((result, i) => {
        if (result.status === "rejected") {
            console.error(
                `Failed to load mock handlers for "${manifest.microfrontends[i].name}":`,
                result.reason,
            );
            return [];
        }
        return result.value;
    });
    const worker = createWorker(remoteHandlerLists.flat());
    await worker.start({ onUnhandledRequest: "bypass" });

    await restoreSession();

    createRoot(container).render(
        <StrictMode>
            <BrowserRouter>
                <App microfrontends={manifest.microfrontends} />
            </BrowserRouter>
        </StrictMode>,
    );
}

main();
