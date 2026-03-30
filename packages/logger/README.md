# @meditrack/logger

Centralized logging package using Winston for structured logging across all MediTrack packages.

## Features

- Winston-based logging with structured output
- Context-aware logging (service/module identification)
- Multiple log levels (debug, info, warn, error)
- Colorized console output
- Child logger support for nested contexts
- TypeScript support

## Usage

### Basic Usage

```typescript
import { Logger } from "@meditrack/logger";

const logger = new Logger("MyService");

logger.info("Service started");
logger.debug("Debug information", { userId: "123" });
logger.warn("Warning message", { reason: "rate_limit" });
logger.error("Error occurred", { error: error.message });
```

### Child Loggers

```typescript
const logger = new Logger("AuthService");
const loginLogger = logger.child("login");

loginLogger.info("Login attempt", { username: "admin" });
// Output: [timestamp] [INFO] [AuthService:login] Login attempt {"username":"admin"}
```

### Custom Configuration

```typescript
import { Logger, LogLevel } from "@meditrack/logger";

const logger = new Logger("MyService", {
  level: LogLevel.DEBUG,
  silent: false,
});
```

## Log Levels

- `DEBUG`: Detailed information for debugging
- `INFO`: General informational messages
- `WARN`: Warning messages for potentially harmful situations
- `ERROR`: Error messages for failures

## Output Format

```
[2024-01-15 10:30:45.123] [INFO] [ServiceName] Message here {"key":"value"}
```
