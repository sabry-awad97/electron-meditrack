import { KeyboardShortcutsHelp } from "@/components/KeyboardShortcutsHelp";
import { Toaster } from "@/components/ui/sonner";
import { QueryProvider } from "@/lib/query-client";
import { HotkeysProvider } from "@/providers/hotkeys-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import {
  HeadContent,
  Outlet,
  createRootRouteWithContext,
} from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";

import "../index.css";

export interface RouterAppContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
  component: RootComponent,
  head: () => ({
    meta: [
      {
        title: "WebHarvest",
      },
      {
        name: "description",
        content: "Professional-grade desktop web scraping application",
      },
    ],
    links: [
      {
        rel: "icon",
        href: "/favicon.ico",
      },
    ],
  }),
});

function RootComponent() {
  return (
    <>
      <HeadContent />
      <QueryProvider>
        <HotkeysProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            disableTransitionOnChange
            storageKey="vite-ui-theme"
          >
            <div className="grid grid-rows-[auto_1fr] h-svh">
              <Outlet />
            </div>
            <Toaster richColors />
            <KeyboardShortcutsHelp />
          </ThemeProvider>
        </HotkeysProvider>
      </QueryProvider>
    </>
  );
}
