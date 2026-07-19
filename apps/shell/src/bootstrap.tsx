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

    const remoteHandlerLists = await Promise.all(
        manifest.microfrontends.map(async (mf) => {
            const mod = await loadRemote<{ handlers: RequestHandler[] }>(
                `${mf.name}/mockHandlers`,
            );
            return mod?.handlers ?? [];
        }),
    );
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
