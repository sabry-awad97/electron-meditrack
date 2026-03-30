import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { prefetchSession, authQueryKeys } from "@meditrack/hooks";
import type { Session } from "@meditrack/schema";

// Get token from localStorage
function getStoredToken(): string | null {
  return localStorage.getItem("auth_token");
}

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ context, location }) => {
    const token = getStoredToken();

    // If no token, redirect to login with return URL
    if (!token) {
      throw redirect({
        to: "/login",
        search: {
          redirect: location.href,
        },
      });
    }

    // Prefetch session validation using the typed queryClient from context
    try {
      await prefetchSession(context.queryClient, token);

      // Check if session is valid from cache
      const session = context.queryClient.getQueryData(
        authQueryKeys.session(token),
      ) as Session | null | undefined;

      if (!session) {
        // Session invalid, redirect to login
        throw redirect({
          to: "/login",
          search: {
            redirect: location.href,
          },
        });
      }

      // Return session data for child routes to use
      return {
        session,
        token,
      };
    } catch (error) {
      // If error is already a redirect, re-throw it
      if (error && typeof error === "object" && "isRedirect" in error) {
        throw error;
      }

      // Session validation failed, redirect to login
      throw redirect({
        to: "/login",
        search: {
          redirect: location.href,
        },
      });
    }
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <>
      <Outlet />
    </>
  );
}
