import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import electron from "vite-plugin-electron/simple";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { builtinModules } from "node:module";

/**
 * Electron Vite Configuration
 *
 * External Module Strategy:
 * -------------------------
 * We externalize modules that should NOT be bundled into the main process:
 *
 * 1. Node.js Built-ins (util, fs, path, etc.)
 *    - Automatically detected using builtinModules
 *    - Includes both prefixed (node:util) and non-prefixed (util) versions
 *    - These are provided by Node.js runtime
 *
 * 2. Electron API
 *    - Provided by Electron runtime, cannot be bundled
 *
 * 3. Native Modules (bcryptjs, jsonwebtoken)
 *    - Have C++ bindings or native code
 *    - Must be installed in node_modules and loaded at runtime
 *    - Bundling would break the native bindings
 *
 * 4. Logging Libraries (winston, logform)
 *    - Use Node.js APIs extensively
 *    - Bundling causes issues with require() calls
 *    - Better to load from node_modules
 *
 * 5. Database/ORM (Prisma, libSQL)
 *    - Platform-specific native bindings
 *    - Generated code that expects to be in node_modules
 *    - Must be external for proper runtime loading
 *
 * Why Externalize?
 * ----------------
 * - Prevents "Cannot find module" errors
 * - Avoids bundling issues with dynamic requires
 * - Ensures native modules work correctly
 * - Reduces bundle size
 * - Allows proper platform-specific code loading
 */

// Create a list of all Node.js built-in modules to externalize
const nodeBuiltins = builtinModules.flatMap((m) => [m, `node:${m}`]);

export default defineConfig({
  base: "./",
  // Use the web app as the root for the renderer
  root: path.resolve(__dirname, "../web"),
  cacheDir: path.resolve(__dirname, ".vite-cache"),
  optimizeDeps: {
    force: true,
  },
  plugins: [
    tailwindcss(),
    tanstackRouter({}),
    react(),
    electron({
      main: {
        entry: path.resolve(__dirname, "src/main.ts"),
        vite: {
          resolve: {
            alias: {
              "~": path.resolve(__dirname, "./src"),
              buffer: "buffer",
            },
          },
          build: {
            outDir: path.resolve(__dirname, "dist-electron"),
            rollupOptions: {
              external: [
                // Externalize all Node.js built-ins (both node: prefixed and non-prefixed)
                ...nodeBuiltins,

                // Electron API - must be external as it's provided by Electron runtime
                "electron",

                // Native modules with C++ bindings - must be external
                // These need to be installed in node_modules and loaded at runtime
                "bcryptjs", // Password hashing (has native fallback)
                "jsonwebtoken", // JWT signing/verification

                // Logging libraries - externalize to avoid bundling issues with Node.js APIs
                "winston",
                "winston-transport",
                "logform",
                "triple-beam",

                // Database and ORM - platform-specific native modules
                "@libsql/win32-x64-msvc", // Windows native binding
                "@libsql/linux-x64-gnu", // Linux native binding
                "@libsql/darwin-x64", // macOS Intel native binding
                "@libsql/darwin-arm64", // macOS ARM native binding
                "@libsql/client", // libSQL client
                "@prisma/adapter-libsql", // Prisma adapter
                "@prisma/client", // Prisma ORM
                "@prisma/client/runtime/client", // Prisma runtime
                ".prisma/client", // Generated Prisma client
              ],
            },
          },
        },
      },
      preload: {
        input: path.resolve(__dirname, "src/preload.ts"),
        vite: {
          resolve: {
            alias: {
              "~": path.resolve(__dirname, "./src"),
            },
          },
          build: {
            outDir: path.resolve(__dirname, "dist-electron"),
          },
        },
      },
      renderer: process.env.NODE_ENV === "test" ? undefined : {},
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "../web/src"),
      "~": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: path.resolve(__dirname, "dist"),
  },
});
