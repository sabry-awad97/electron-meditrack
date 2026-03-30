import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  useLogin,
  useBranchSelectOptions,
  useIPAddress,
  useDeviceInfo,
} from "@meditrack/hooks";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MonoText, StatusBadge } from "@/components/primitives";
import { useAuthToken } from "@/hooks/useAuthToken";

/**
 * Login route - PharmaCare Authentication
 *
 * Professional pharmacy management system login with branch selection.
 * Follows the WebHarvest design system with dark theme and green accents.
 */

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const { setToken } = useAuthToken();
  const { data: branchOptions, isLoading: branchesLoading } =
    useBranchSelectOptions();
  const { data: ipInfo } = useIPAddress();
  const { data: deviceInfo } = useDeviceInfo();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [branchId, setBranchId] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      const result = await loginMutation.mutateAsync({
        usernameOrEmail: username,
        password,
        branchId,
        deviceInfo: {
          deviceId: deviceInfo?.deviceId || null,
          deviceName: deviceInfo?.deviceName || null,
          ipAddress: ipInfo?.ipAddress || null,
          userAgent: navigator.userAgent,
        },
      });

      // Store token
      setToken(result.token);

      // Redirect to dashboard or intended page
      const searchParams = new URLSearchParams(window.location.search);
      const redirect = searchParams.get("redirect") || "/";
      navigate({ to: redirect });
    } catch (error) {
      console.error("❌ Login Failed:", error);
      // Handle error (show toast, etc.)
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: "var(--bg)" }}
    >
      {/* Background noise texture */}
      <div
        className="absolute inset-0 opacity-[0.35] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Main login container */}
      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-start gap-3 mb-2">
            <div
              className="w-8 h-8 rounded flex items-center justify-center mt-1"
              style={{ background: "var(--accent-green)" }}
            >
              <span
                className="font-mono text-sm font-bold"
                style={{ color: "var(--bg)" }}
              >
                💊
              </span>
            </div>
            <div className="flex flex-col items-start">
              <h1
                className="font-display text-2xl font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                PharmaCare
              </h1>
              <MonoText
                size="xs"
                color="muted"
                className="uppercase tracking-[2px]"
              >
                Pharmacy Management System
              </MonoText>
            </div>
          </div>
        </div>

        {/* Login Card */}
        <Card
          className="shadow-2xl"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle
                className="font-mono text-[11px] tracking-[2.5px] uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                System Access
              </CardTitle>
              <StatusBadge status="idle" className="text-[8px]">
                Secure
              </StatusBadge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Demo Credentials */}
            <div
              className="p-3 rounded-md border"
              style={{
                background: "rgba(0, 229, 160, 0.05)",
                borderColor: "rgba(0, 229, 160, 0.2)",
              }}
            >
              <MonoText size="xs" color="green" className="mb-2 block">
                Demo Credentials:
              </MonoText>
              <div className="grid grid-cols-2 gap-2 text-[9px]">
                <div>
                  <MonoText size="xs" color="muted" className="block">
                    Admin:
                  </MonoText>
                  <MonoText size="xs" color="primary">
                    admin / password123
                  </MonoText>
                  <MonoText size="xs" color="muted" className="text-[8px]">
                    PIN: 1234
                  </MonoText>
                </div>
                <div>
                  <MonoText size="xs" color="muted" className="block">
                    Manager:
                  </MonoText>
                  <MonoText size="xs" color="primary">
                    sarah.johnson / password123
                  </MonoText>
                  <MonoText size="xs" color="muted" className="text-[8px]">
                    PIN: 2345
                  </MonoText>
                </div>
                <div>
                  <MonoText size="xs" color="muted" className="block">
                    Pharmacist:
                  </MonoText>
                  <MonoText size="xs" color="primary">
                    john.smith / password123
                  </MonoText>
                  <MonoText size="xs" color="muted" className="text-[8px]">
                    PIN: 3456
                  </MonoText>
                </div>
                <div>
                  <MonoText size="xs" color="muted" className="block">
                    Cashier:
                  </MonoText>
                  <MonoText size="xs" color="primary">
                    mike.davis / password123
                  </MonoText>
                  <MonoText size="xs" color="muted" className="text-[8px]">
                    PIN: 4567
                  </MonoText>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Quick Fill Buttons */}
              <div className="flex gap-1 flex-wrap">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setUsername("admin");
                    setPassword("password123");
                    setBranchId(branchOptions?.[0]?.value || "MAIN");
                  }}
                  className="text-[8px] h-5 px-2"
                  style={{ color: "var(--accent-green)" }}
                >
                  Admin
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setUsername("sarah.johnson");
                    setPassword("password123");
                    setBranchId(branchOptions?.[0]?.value || "MAIN");
                  }}
                  className="text-[8px] h-5 px-2"
                  style={{ color: "var(--accent-green)" }}
                >
                  Manager
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setUsername("john.smith");
                    setPassword("password123");
                    setBranchId(branchOptions?.[0]?.value || "MAIN");
                  }}
                  className="text-[8px] h-5 px-2"
                  style={{ color: "var(--accent-green)" }}
                >
                  Pharmacist
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setUsername("mike.davis");
                    setPassword("password123");
                    setBranchId(branchOptions?.[0]?.value || "MAIN");
                  }}
                  className="text-[8px] h-5 px-2"
                  style={{ color: "var(--accent-green)" }}
                >
                  Cashier
                </Button>
              </div>

              {/* Username Field */}
              <div className="space-y-2">
                <label
                  className="block font-mono text-[10px] tracking-[1px] uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  Username / Email
                </label>
                <Input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-8 font-mono text-[11px] focus:ring-2 focus:ring-opacity-30"
                  style={
                    {
                      background: "var(--surface2)",
                      borderColor: "var(--border-color)",
                      color: "var(--text-primary)",
                      "--tw-ring-color": "var(--accent-green)",
                    } as React.CSSProperties
                  }
                  placeholder="Enter your credentials"
                />
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <label
                  className="block font-mono text-[10px] tracking-[1px] uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  Password
                </label>
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-8 font-mono text-[11px] focus:ring-2 focus:ring-opacity-30"
                  style={
                    {
                      background: "var(--surface2)",
                      borderColor: "var(--border-color)",
                      color: "var(--text-primary)",
                      "--tw-ring-color": "var(--accent-green)",
                    } as React.CSSProperties
                  }
                  placeholder="Enter your password"
                />
              </div>

              {/* Branch Selection */}
              <div className="space-y-2">
                <label
                  className="block font-mono text-[10px] tracking-[1px] uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  Branch Location
                </label>
                <select
                  required
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  disabled={branchesLoading}
                  className="w-full h-8 rounded-md px-3 font-mono text-[11px] focus:ring-2 focus:ring-opacity-30 focus:outline-none disabled:opacity-50"
                  style={
                    {
                      background: "var(--surface2)",
                      borderColor: "var(--border-color)",
                      color: "var(--text-primary)",
                      "--tw-ring-color": "var(--accent-green)",
                    } as React.CSSProperties
                  }
                >
                  <option value="" style={{ background: "var(--surface2)" }}>
                    {branchesLoading
                      ? "Loading branches..."
                      : "Select branch location"}
                  </option>
                  {branchOptions?.map((branch) => (
                    <option
                      key={branch.id}
                      value={branch.value}
                      style={{ background: "var(--surface2)" }}
                    >
                      {branch.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Error Display */}
              {loginMutation.error && (
                <div
                  className="p-3 rounded-md"
                  style={{
                    background: "rgba(255, 71, 87, 0.15)",
                    borderColor: "rgba(255, 71, 87, 0.3)",
                    border: "1px solid",
                  }}
                >
                  <MonoText size="xs" color="danger">
                    {loginMutation.error.message ||
                      "Authentication failed. Please verify your credentials."}
                  </MonoText>
                </div>
              )}

              {/* Login Button */}
              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full h-8 font-mono text-[10px] tracking-[1px] uppercase font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                style={{
                  background: "var(--accent-green)",
                  color: "var(--bg)",
                }}
              >
                {loginMutation.isPending ? (
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 border rounded-full animate-spin"
                      style={{
                        borderColor: "rgba(10, 12, 15, 0.3)",
                        borderTopColor: "var(--bg)",
                      }}
                    />
                    Authenticating...
                  </div>
                ) : (
                  "Access System"
                )}
              </Button>
            </form>

            {/* Forgot Password Link */}
            <div className="text-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => navigate({ to: "/reset-password/request" })}
                className="text-[10px] h-6 px-2 font-mono"
                style={{ color: "var(--accent-green)" }}
              >
                Forgot Password?
              </Button>
            </div>

            {/* Footer Info */}
            <div
              className="pt-4 border-t"
              style={{ borderColor: "var(--border-color)" }}
            >
              <div className="flex items-center justify-between">
                <MonoText size="xs" color="muted">
                  v2.1.4
                </MonoText>
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ background: "var(--accent-green)" }}
                  />
                  <MonoText size="xs" color="muted">
                    System Online
                  </MonoText>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <div className="mt-6 text-center">
          <MonoText size="xs" color="muted" className="leading-relaxed">
            Authorized personnel only. All access attempts are logged and
            monitored.
            <br />
            For technical support, contact IT at ext. 2847
          </MonoText>
        </div>
      </div>
    </div>
  );
}
