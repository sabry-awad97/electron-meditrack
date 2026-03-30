import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { prefetchSession, authQueryKeys } from "@meditrack/hooks";
import type { Session } from "@meditrack/schema";

// Get token from localStorage (or your preferred storage)
function getStoredToken(): string | null {
  return localStorage.getItem("auth_token");
}

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const token = getStoredToken();

    // If no token, allow the component to render (it will redirect to login)
    if (!token) {
      return { needsAuth: true };
    }

    // Prefetch session validation using the typed queryClient from context
    try {
      await prefetchSession(context.queryClient, token);

      // Check if session is valid from cache
      const session = context.queryClient.getQueryData(
        authQueryKeys.session(token),
      ) as Session | null | undefined;

      if (!session) {
        return { needsAuth: true };
      }

      return {
        needsAuth: false,
        session,
        token,
      };
    } catch (error) {
      return { needsAuth: true };
    }
  },
  component: RootIndex,
});

function RootIndex() {
  const navigate = useNavigate();
  const { needsAuth } = Route.useRouteContext();

  useEffect(() => {
    if (needsAuth) {
      navigate({ to: "/login", replace: true });
    } else {
      // If authenticated, redirect to the main app
      navigate({ to: "/inventory", replace: true });
    }
  }, [needsAuth, navigate]);

  return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <p>{needsAuth ? "Redirecting to login..." : "Redirecting to app..."}</p>
    </div>
  );
}
