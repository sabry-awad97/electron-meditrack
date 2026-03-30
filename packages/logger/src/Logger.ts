import * as winston from "winston";

export enum LogLevel {
  DEBUG = "debug",
  INFO = "info",
  WARN = "warn",
  ERROR = "error",
}

/**
 * Logger configuration options
 */
export interface LoggerOptions {
  level?: LogLevel;
  silent?: boolean;
  format?: winston.Logform.Format;
}

/**
 * Create a Winston logger instance with context
 */
export function createLogger(
  context: string,
  options: LoggerOptions = {},
): winston.Logger {
  const { level = LogLevel.INFO, silent = false, format } = options;

  const defaultFormat = winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
      const metaStr = Object.keys(meta).length
        ? ` ${JSON.stringify(meta)}`
        : "";
      return `[${timestamp}] [${level.toUpperCase()}] [${context}] ${message}${metaStr}`;
    }),
  );

  return winston.createLogger({
    level,
    silent,
    format: format || defaultFormat,
    defaultMeta: { context },
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          defaultFormat,
        ),
      }),
    ],
  });
}

/**
 * Logger class with context
 */
export class Logger {
  private logger: winston.Logger;

  constructor(
    private context: string,
    options: LoggerOptions = {},
  ) {
    this.logger = createLogger(context, options);
  }

  debug(message: string, meta?: Record<string, any>): void {
    this.logger.debug(message, meta);
  }

  info(message: string, meta?: Record<string, any>): void {
    this.logger.info(message, meta);
  }

  warn(message: string, meta?: Record<string, any>): void {
    this.logger.warn(message, meta);
  }

  error(message: string, meta?: Record<string, any>): void {
    this.logger.error(message, meta);
  }

  /**
   * Create a child logger with additional context
   */
  child(childContext: string): Logger {
    return new Logger(`${this.context}:${childContext}`, {
      level: this.logger.level as LogLevel,
      silent: this.logger.silent,
    });
  }

  /**
   * Set log level
   */
  setLevel(level: LogLevel): void {
    this.logger.level = level;
  }
}
