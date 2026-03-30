import { ipcMain, type IpcMainEvent } from "electron";
import { RPCHandler } from "@orpc/server/message-port";
import { onError } from "@orpc/server";
import { Logger } from "~/utils/Logger";
import type { IRPCServer } from "~/services/interfaces/IRPCServer";
import { RPCError, ErrorCodes } from "~/utils/ApplicationError";
import { ErrorHandler } from "~/utils/ErrorHandler";

export class RPCServer implements IRPCServer {
  private handler: RPCHandler<any>;
  private readonly channelName = "start-orpc-server";
  private readonly logger: Logger;
  private readonly errorHandler: ErrorHandler;

  constructor(router: any) {
    this.logger = new Logger("RPCServer");
    this.errorHandler = new ErrorHandler(this.logger);

    this.handler = new RPCHandler(router, {
      // Inject headers into context for authentication middleware
      rootInterceptors: [
        async ({ context, request, next, prefix }) => {
          return next({
            context: { ...context, headers: request.headers },
            request,
            prefix,
          });
        },
      ],
      interceptors: [
        onError((error) => {
          this.errorHandler.handle(error, "RPCServer.handler");
        }),
      ],
    });
  }

  start(): void {
    ipcMain.on(this.channelName, this.handleConnection.bind(this));
    this.logger.info(`Started on channel: ${this.channelName}`);
  }

  stop(): void {
    ipcMain.removeAllListeners(this.channelName);
    this.logger.info("Stopped");
  }

  private async handleConnection(event: IpcMainEvent): Promise<void> {
    try {
      const [serverPort] = event.ports;

      if (!serverPort) {
        throw new RPCError(
          "No port received from IPC event",
          ErrorCodes.RPC_NO_PORT,
          false,
        );
      }

      this.handler.upgrade(serverPort);
      serverPort.start();

      this.logger.info("Client connected");
    } catch (error) {
      this.errorHandler.handle(error, "RPCServer.handleConnection");
    }
  }
}
