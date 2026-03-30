# Meditrack - Pharmacy Management System

> A professional desktop pharmacy management application built with Electron, React, and modern web technologies

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Electron-40.6-47848F.svg)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19.2-61DAFB.svg)](https://reactjs.org/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## Overview

Meditrack is a modern desktop application designed for pharmacy management. Built with cutting-edge technologies and best practices, it provides prescription management, point of sale, inventory tracking, and comprehensive patient management capabilities.

### Key Features

- **Prescription Management** - Complete prescription workflow with verification and fulfillment tracking
- **Point of Sale (POS)** - Fast checkout with barcode scanning, multiple payment methods, and receipt printing
- **Inventory Management** - Real-time stock tracking, low stock alerts, and automated reordering
- **Patient Management** - Comprehensive patient records and prescription history
- **Drug Lookup** - Quick access to medication information and interactions
- **Reports & Analytics** - Daily reports, sales analytics, and inventory insights
- **Keyboard Shortcuts** - Comprehensive hotkeys for efficient navigation and actions (press `Cmd+/` or `Ctrl+/` to view all)
- **Professional UI** - Dark theme with compact design optimized for desktop use

## Architecture

Meditrack follows a modern component-based architecture:

```
┌─────────────────────────────────────────────────────────┐
│  Presentation Layer (React + TanStack Router)           │
│  - Compound Components (Page, StatusBar, etc.)          │
│  - CVA-based Styling with Tailwind CSS                  │
├─────────────────────────────────────────────────────────┤
│  State Management (TanStack Query + oRPC)               │
│  - Type-safe RPC communication                          │
│  - Optimistic updates and caching                       │
├─────────────────────────────────────────────────────────┤
│  Main Process (Electron)                                │
│  - Window Management with CSP                           │
│  - Database Service with auto-backup                    │
│  - RPC Server for IPC                                   │
├─────────────────────────────────────────────────────────┤
│  Data Layer (Prisma + LibSQL)                           │
│  - Type-safe database access                            │
│  - Automatic migrations                                 │
│  - Hourly backups                                       │
└─────────────────────────────────────────────────────────┘
```

## Tech Stack

### Frontend

- **React 19** - Modern UI library with concurrent features
- **TanStack Router** - Type-safe file-based routing
- **TanStack Query** - Powerful server state management
- **Tailwind CSS 4** - Utility-first styling with CSS variables
- **shadcn/ui** - High-quality accessible components
- **CVA** - Class Variance Authority for type-safe variants
- **Radix UI** - Accessible component primitives

### Backend

- **Electron 40** - Cross-platform desktop framework
- **Node.js** - JavaScript runtime
- **Prisma 7** - Type-safe database ORM
- **LibSQL** - Embedded SQLite database
- **oRPC** - Type-safe RPC communication
- **Zod** - Runtime schema validation

### Build Tools

- **Vite 7** - Lightning-fast build tool with HMR
- **Turbo** - High-performance monorepo task runner
- **Electron Builder** - Application packaging
- **TypeScript 5** - Static type checking
- **Bun** - Fast package manager and runtime

## Project Structure

```
Meditrack/
├── apps/
│   └── web/                      # Main Electron application
│       ├── electron/             # Main process code
│       │   ├── core/            # Application core
│       │   │   ├── Application.ts      # App lifecycle
│       │   │   ├── WindowManager.ts    # Window & CSP management
│       │   │   └── RPCServer.ts        # IPC server
│       │   ├── services/        # Business logic
│       │   │   └── DatabaseService.ts  # DB with auto-backup
│       │   ├── config/          # Configuration
│       │   └── utils/           # Utilities (Logger, Paths)
│       ├── src/                 # Renderer process (React)
│       │   ├── routes/          # Pages (Prescriptions, POS, Inventory)
│       │   ├── components/      # React components
│       │   │   ├── layout/      # Layout components (Page, StatusBar)
│       │   │   ├── primitives/  # Base UI components
│       │   │   └── ui/          # shadcn/ui components
│       │   └── lib/             # Client utilities
│       └── data/                # Development database
├── packages/
│   ├── api/                     # Type-safe RPC layer
│   ├── db/                      # Database package
│   ├── schema/                  # Zod validation schemas
│   ├── hooks/                   # Shared React hooks
│   └── config/                  # Shared TypeScript config
└── COMPONENT_PATTERNS.md        # Component architecture guide
```

## Component Architecture

Meditrack uses a compound component pattern inspired by shadcn/ui for maximum flexibility and zero code duplication.

### Page Component Pattern

```tsx
<Page
  title="Meditrack — Page Title"
  statusBar={
    <StatusBar>
      <StatusBar.Left>
        <StatusBar.Item icon="💊" label="Module" />
      </StatusBar.Left>
      <StatusBar.Right>
        <StatusBar.Item icon="⚡" label="System" color="green" />
      </StatusBar.Right>
    </StatusBar>
  }
>
  <Page.Left>
    <AppSidebar sections={[...]} />
  </Page.Left>

  <Page.Content>
    {/* Main content */}
  </Page.Content>

  <Page.Right>
    <StatsPanel stats={[...]} />
  </Page.Right>
</Page>
```

See [COMPONENT_PATTERNS.md](COMPONENT_PATTERNS.md) for detailed architecture documentation.

## Getting Started

### Prerequisites

- **Node.js** 20+ or **Bun** 1.3+
- **Git**

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/Meditrack.git
cd Meditrack
```

2. Install dependencies:

```bash
bun install
```

3. Generate Prisma client:

```bash
bun run db:generate
```

4. Push database schema:

```bash
bun run db:push
```

### Development

Start the development server:

```bash
bun run dev:web
```

This will:

- Start Vite dev server with HMR
- Launch Electron with DevTools open
- Enable automatic reloading on code changes
- Show professional shutdown overlay on close

### Building

Build the application for production:

```bash
cd apps/web
bun run build
```

This creates platform-specific installers in `apps/web/release/`.

## Available Scripts

### Root Level

- `bun run dev` - Start all apps in development mode
- `bun run build` - Build all apps
- `bun run check-types` - Type check all packages
- `bun run dev:web` - Start web app only
- `bun run db:push` - Push database schema
- `bun run db:studio` - Open Prisma Studio
- `bun run db:generate` - Generate Prisma client
- `bun run db:migrate` - Run database migrations

### Web App (`apps/web`)

- `bun run dev` - Start development server
- `bun run build` - Build and package application
- `bun run check-types` - Type check the app

## Features

### Prescription Management

- Active prescription queue
- Patient information display
- Medication details with dosage
- Prescriber verification
- Insurance claim submission
- Drug interaction checking
- Label printing

### Point of Sale

- Fast barcode scanning
- Multiple payment methods (Card, Cash, Insurance, Digital)
- Real-time cart management
- Tax calculation
- Receipt printing
- Transaction history
- Frequent items quick access

### Inventory Management

- Real-time stock tracking
- Low stock alerts
- Out of stock notifications
- Category-based filtering
- Supplier order management
- Stock value tracking
- Automated reordering

## Database

Meditrack uses SQLite via LibSQL for local data storage.

### Development

Database location: `apps/web/data/local.db`

### Production

Database location varies by platform:

- **Windows**: `%APPDATA%\Meditrack\database\app.db`
- **macOS**: `~/Library/Application Support/Meditrack/database/app.db`
- **Linux**: `~/.config/Meditrack/database/app.db`

### Automatic Backups

- Backups run every hour (configurable)
- Keeps last 10 backups by default
- Stored in `database/backups/` directory
- Automatic cleanup of old backups

## Security

### Content Security Policy

Meditrack implements a robust CSP using Electron's session API:

**Development CSP** (permissive for HMR):

- Allows `unsafe-eval` for Vite HMR
- WebSocket connections for hot reload
- Google Fonts integration

**Production CSP** (strict):

- No `unsafe-eval`
- Restricted script sources
- Minimal external connections

### Best Practices

- Context isolation enabled
- Node integration disabled
- Preload script for secure IPC
- Type-safe RPC communication
- Input validation with Zod

## Design System

### Color Palette

- **Background**: `#0d1014` - Dark background
- **Accent Green**: `#00e5a0` - Primary interactive color
- **Border**: Consistent border color via CSS variables
- **Status Colors**: Green (success), Orange (warning), Red (error), Purple (info)

### Typography

- **Font**: Monospace for technical displays
- **Sizes**: Compact (8px-11px) for desktop optimization
- **Spacing**: Letter spacing for uppercase labels

### Components

- Compound component pattern
- CVA for type-safe variants
- Zero code duplication
- Consistent styling across pages

## API Communication

Type-safe RPC communication between main and renderer processes:

### Server Side (Main Process)

```typescript
import { os } from "@orpc/server";
import { mySchema } from "@meditrack/schema";

export const router = os.router({
  controlWindow: os
    .input(z.enum(["minimize", "maximize", "close"]))
    .handler(async (action) => {
      // Implementation
    }),
});
```

### Client Side (Renderer Process)

```typescript
import { orpc } from "@/lib/orpc";
import { useMutation } from "@tanstack/react-query";

function useWindowControl() {
  return useMutation({
    mutationFn: (action) => orpc.controlWindow.call(action),
  });
}
```

## Logging

Structured logging system with context:

```typescript
import { Logger } from "~/utils/Logger";

const logger = new Logger("MyService");

logger.debug("Debug message");
logger.info("Info message");
logger.warn("Warning message");
logger.error("Error message", error);
```

Logs include:

- ISO 8601 timestamp
- Log level (DEBUG, INFO, WARN, ERROR)
- Context (service name)
- Message and optional data

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Follow the component patterns in `COMPONENT_PATTERNS.md`
4. Use CVA for component variants
5. Maintain zero code duplication
6. Add TypeScript types for all code
7. Test on multiple platforms
8. Commit your changes (`git commit -m 'Add amazing feature'`)
9. Push to the branch (`git push origin feature/amazing-feature`)
10. Open a Pull Request

### Code Style

- Use TypeScript strict mode
- Follow compound component pattern
- Use CVA for variants instead of inline conditionals
- Maintain consistent design tokens
- Add JSDoc comments for public APIs
- Write meaningful commit messages

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Built with [Electron](https://www.electronjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Component patterns inspired by [Radix UI](https://www.radix-ui.com/)
- Icons from [Lucide](https://lucide.dev/)
- Styling with [Tailwind CSS](https://tailwindcss.com/)

## Support

For issues, questions, or contributions:

- Open an issue on [GitHub](https://github.com/yourusername/Meditrack/issues)
- Check the [COMPONENT_PATTERNS.md](COMPONENT_PATTERNS.md) documentation
- Review the codebase for examples

---

**Built with ❤️ for modern pharmacy management**
