/**
 * RPC Server Interface
 * Defines the contract for IPC communication server
 */
export interface IRPCServer {
  /**
   * Start the RPC server and begin listening for connections
   */
  start(): void;

  /**
   * Stop the RPC server and clean up listeners
   */
  stop(): void;
}
