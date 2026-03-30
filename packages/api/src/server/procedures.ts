import { os, onError, onFinish, onStart, onSuccess } from "@orpc/server";
import type { AuthService } from "./services/AuthService";
import type { AuthenticatedContext } from "./middleware/requirePermission";
import { Logger } from "@meditrack/logger";

const logger = new Logger("procedures");

/**
 * Base context that all procedures have access to
 * In Electron, this is set up by the RPC handler
 */
export interface BaseContext {
  token?: string;
  headers?: Record<string, string>;
  // Add other base context properties as needed
}

/**
 * Type for the authenticated procedure returned by createAuthedProcedure
 */
export type AuthedProcedure = ReturnType<typeof createAuthedProcedure>;

/**
 * Extract token from context or headers
 * In Electron with orpc, token comes from Authorization header
 */
function extractToken(context: BaseContext): string | null {
  // First check if token is directly in context
  if (context.token) {
    return context.token;
  }

  // Check Authorization header (Bearer token)
  if (context.headers?.authorization) {
    const authHeader = context.headers.authorization;
    if (authHeader.startsWith("Bearer ")) {
      return authHeader.substring(7); // Remove "Bearer " prefix
    }
    return authHeader;
  }

  return null;
}

/**
 * Create authenticated middleware that validates session from context
 *
 * In Electron, the token should be passed through headers by the client.
 * The client should set up the Authorization header when making RPC calls.
 */
export function createAuthMiddleware(authService: AuthService) {
  return os.$context<BaseContext>().middleware(async ({ context, next }) => {
    const token = extractToken(context);

    if (!token) {
      logger.warn("Authentication failed - no token in context or headers", {
        hasContext: !!context,
        hasHeaders: !!context.headers,
        headers: context.headers,
      });
      throw new Error("Authentication required: No token provided");
    }

    logger.debug("Validating session", {
      token: token.substring(0, 10) + "...",
    });

    try {
      // Validate session and get user
      const sessionWithUser = await authService.validateSession(token);

      logger.debug("Authentication successful", {
        userId: sessionWithUser.user.id,
        username: sessionWithUser.user.username,
        sessionId: sessionWithUser.id,
      });

      // Inject authenticated context
      return next({
        context: {
          user: sessionWithUser.user,
          session: sessionWithUser,
          ipAddress: null, // TODO: Extract from Electron main process if needed
          userAgent: null, // TODO: Extract from Electron main process if needed
        } satisfies AuthenticatedContext,
      });
    } catch (error) {
      logger.warn("Authentication failed", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      throw new Error("Authentication failed: Invalid or expired token");
    }
  });
}

/**
 * Create authenticated base procedure
 * Use this as the base for all protected endpoints
 *
 * Includes built-in middleware for:
 * - Authentication validation
 * - Request lifecycle logging with user context and performance tracking
 *
 * @example
 * ```ts
 * const authed = createAuthedProcedure(authService);
 *
 * const protectedRouter = os.router({
 *   getData: authed
 *     .handler(async ({ context }) => {
 *       // context.user is available here
 *       return { data: "protected" };
 *     })
 * });
 * ```
 */
export function createAuthedProcedure(authService: AuthService) {
  // Track request start time for performance monitoring
  let startTime = 0;

  return os
    .$context<BaseContext>()
    .use(createAuthMiddleware(authService))
    .use(
      onStart(({ context, path }) => {
        const authContext = context as unknown as AuthenticatedContext;
        startTime = Date.now();

        logger.debug("Authenticated request started", {
          path: path.join("."),
          userId: authContext.user?.id,
          username: authContext.user?.username,
          sessionId: authContext.session?.id,
        });
      }),
    )
    .use(
      onSuccess(({ context, output }) => {
        const authContext = context as unknown as AuthenticatedContext;
        const duration = Date.now() - startTime;

        logger.debug("Authenticated request succeeded", {
          userId: authContext.user?.id,
          username: authContext.user?.username,
          duration: `${duration}ms`,
          hasOutput: output !== undefined,
        });
      }),
    )
    .use(
      onError(({ message, name, stack }) => {
        const duration = Date.now() - startTime;

        logger.error("Authenticated request failed", {
          errorName: name,
          errorMessage: message,
          duration: `${duration}ms`,
          stack,
        });
      }),
    )
    .use(
      onFinish(([err, data, isSuccess]) => {
        const duration = Date.now() - startTime;

        logger.debug("Authenticated request finished", {
          success: isSuccess,
          hasError: err !== null,
          hasData: data !== undefined,
          duration: `${duration}ms`,
        });
      }),
    );
}
