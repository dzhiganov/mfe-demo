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
        path: path.resolve(__dirname, "../../dist/apps/orders"),
        publicPath: "auto",
        uniqueName: "orders",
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
                oneOf: [
                    {
                        test: /\.module\.css$/,
                        type: "css/module",
                        parser: { namedExports: false },
                    },
                    { test: /\.css$/, type: "css" },
                ],
            },
        ],
    },
    plugins: [
        new rspack.HtmlRspackPlugin({ template: "./src/index.html" }),
        new ModuleFederationPlugin({
            name: "orders",
            filename: "remoteEntry.js",
            exposes: {
                "./Root": "./src/Root.tsx",
                "./mockHandlers": "./src/mocks/handlers.ts",
            },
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
        port: 4202,
        historyApiFallback: true,
        hot: true,
        headers: { "Access-Control-Allow-Origin": "*" },
    },
};
