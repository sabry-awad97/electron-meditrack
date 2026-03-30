# Electron App

Standalone Electron application workspace (main process only).

## Architecture

This workspace contains only the Electron main process code. The renderer (UI) is provided by the `web` workspace.

**To run the full Electron app:**

1. Build the web app: `bun run build --filter=web`
2. Copy `apps/web/dist` to `apps/electron/dist`
3. Run electron: `bun run dev --filter=electron`

## Scripts

- `bun run dev` - Start Electron in development mode
- `bun run build` - Build the Electron app
- `bun run check-types` - Type check
- `bun run test` - Run tests

## Structure

- `src/` - Main process source code
  - `main.ts` - Main process entry
  - `preload.ts` - Preload script
  - `config/` - Configuration modules
  - `core/` - Core application logic
  - `services/` - Service layer
  - `utils/` - Utilities
  - `__tests__/` - Test files

## Development

The electron app expects the renderer to be built in the `dist/` folder. In development, it will try to connect to the Vite dev server running on the web workspace.
