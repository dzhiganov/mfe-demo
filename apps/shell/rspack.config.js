const path = require("path");
const rspack = require("@rspack/core");
const {
    ModuleFederationPlugin,
} = require("@module-federation/enhanced/rspack");
const { ReactRefreshRspackPlugin } = require("@rspack/plugin-react-refresh");

const isDev = process.env.NODE_ENV !== "production";

module.exports = {
    context: __dirname,
    entry: "./src/main.tsx",
    mode: isDev ? "development" : "production",
    devtool: isDev ? "source-map" : false,
    output: {
        path: path.resolve(__dirname, "../../dist/apps/shell"),
        // Not 'auto': the shell's index.html is served for every client-side
        // route via historyApiFallback, so a page freshly loaded at a nested
        // path (e.g. /orders/1 — a duplicated tab, a hard refresh, a shared
        // link) must still resolve main.js to the site root, not relative
        // to that path.
        publicPath: "/",
        uniqueName: "shell",
        clean: true,
    },
    resolve: {
        extensions: [".ts", ".tsx", ".js", ".jsx"],
        alias: {
            "@advancedfrontend/contracts$": path.resolve(
                __dirname,
                "../../libs/contracts/src/index.ts",
            ),
            "@advancedfrontend/ui/tokens.css$": path.resolve(
                __dirname,
                "../../libs/ui/src/tokens.css",
            ),
            "@advancedfrontend/ui$": path.resolve(
                __dirname,
                "../../libs/ui/src/index.ts",
            ),
            "@advancedfrontend/auth-session/internal$": path.resolve(
                __dirname,
                "../../libs/auth-session/src/internal.ts",
            ),
            "@advancedfrontend/auth-session$": path.resolve(
                __dirname,
                "../../libs/auth-session/src/index.ts",
            ),
        },
    },
    module: {
        rules: [
            {
                test: /\.(ts|tsx)$/,
                use: {
                    loader: "builtin:swc-loader",
                    options: {
                        jsc: {
                            parser: { syntax: "typescript", tsx: true },
                            transform: {
                                react: {
                                    runtime: "automatic",
                                    development: isDev,
                                    refresh: isDev,
                                },
                            },
                        },
                    },
                },
            },
            {
                test: /\.css$/,
                type: "css",
            },
        ],
    },
    plugins: [
        new rspack.HtmlRspackPlugin({ template: "./src/index.html" }),
        new rspack.CopyRspackPlugin({
            patterns: [{ from: "public", to: "." }],
        }),
        new ModuleFederationPlugin({
            name: "shell",
            shared: {
                react: { singleton: true, requiredVersion: false },
                "react-dom": { singleton: true, requiredVersion: false },
                "react-router-dom": { singleton: true, requiredVersion: false },
                "@advancedfrontend/auth-session": {
                    singleton: true,
                    requiredVersion: false,
                },
            },
        }),
        isDev && new ReactRefreshRspackPlugin(),
    ].filter(Boolean),
    devServer: {
        port: 4200,
        historyApiFallback: true,
        hot: true,
        static: { directory: path.resolve(__dirname, "public") },
    },
};
