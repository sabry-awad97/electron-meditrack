import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/message-port";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { RouterClient } from "@orpc/server";
import type { AppRouter } from "../server/router";

/**
 * Create oRPC client for Electron renderer process
 * Uses MessagePort for IPC communication
 *
 * @param getToken - Function that returns the current authentication token
 * @returns TanStack Query utils with typed client
 *
 * @example
 * ```ts
 * // With localStorage
 * const orpc = createElectronClient(() => localStorage.getItem("auth_token"));
 *
 * // With custom token provider
 * const orpc = createElectronClient(() => myAuthStore.getToken());
 * ```
 */
export function createElectronClient(getToken: () => string | null) {
  // Create MessageChannel and setup ports
  const { port1: clientPort, port2: serverPort } = new MessageChannel();

  // Send server port to preload script (Electron renderer context)
  (globalThis as any).window.postMessage("start-orpc-client", "*", [
    serverPort,
  ]);

  // Create RPC link with client port and headers
  const link = new RPCLink({
    port: clientPort,
    // Inject auth token into every request via headers
    headers: () => {
      const token = getToken();
      return {
        authorization: token ? `Bearer ${token}` : "",
      };
    },
  });

  // Start the client port
  clientPort.start();

  // Create the typed client
  const client: RouterClient<AppRouter> = createORPCClient(link);

  // Create TanStack Query utils
  return createTanstackQueryUtils(client);
}
