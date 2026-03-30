export interface IAppConfig {
  window: {
    width: number;
    height: number;
    minWidth?: number;
    minHeight?: number;
  };
  rpc: {
    channelName: string;
  };
  isDevelopment: boolean;
}

export class AppConfig implements IAppConfig {
  window = {
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
  };

  rpc = {
    channelName: "start-orpc-server",
  };

  get isDevelopment(): boolean {
    return process.env.NODE_ENV === "development";
  }
}

export const appConfig = new AppConfig();
