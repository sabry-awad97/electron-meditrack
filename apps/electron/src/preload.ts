import { ipcRenderer } from "electron";

// --------- oRPC Message Port Forwarding ---------
window.addEventListener("message", (event: MessageEvent) => {
  if (event.data === "start-orpc-client" && event.ports.length > 0) {
    const serverPort = event.ports[0];
    if (serverPort) {
      ipcRenderer.postMessage("start-orpc-server", null, [serverPort]);
    }
  }
});
