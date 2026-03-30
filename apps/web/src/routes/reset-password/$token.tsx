import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useResetPasswordWithToken } from "@meditrack/hooks";
import { useForm } from "@tanstack/react-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldLabel,
  FieldError,
  FieldGroup,
} from "@/components/ui/field";
import { MonoText, StatusBadge } from "@/components/primitives";
import { toast } from "sonner";

// Password validation function
const validatePassword = (password: string): string | null => {
  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter";
  }
  if (!/\d/.test(password)) {
    return "Password must contain at least one number";
  }
  return null;
};

/**
 * Password Reset Form Route
 *
 * Allows users to set a new password using a reset token.
 * Validates password strength and requires confirmation.
 */

export const Route = createFileRoute("/reset-password/$token")({
  component: PasswordResetFormPage,
});

function PasswordResetFormPage() {
  const navigate = useNavigate();
  const { token } = Route.useParams();
  const mutation = useResetPasswordWithToken();

  const form = useForm({
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
    onSubmit: async ({ value }) => {
      // Validate passwords match
      if (value.newPassword !== value.confirmPassword) {
        toast.error("Passwords do not match");
        return;
      }

      // Validate password strength using schema
      const validationError = validatePassword(value.newPassword);
      if (validationError) {
        toast.error(validationError);
        return;
      }

      try {
        await mutation.mutateAsync({
          token,
          newPassword: value.newPassword,
        });

        toast.success("Password reset successfully");

        // Navigate to login
        setTimeout(() => {
          navigate({ to: "/login" });
        }, 1500);
      } catch (error: any) {
        toast.error(error.message || "Failed to reset password");
      }
    },
  });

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

      {/* Main container */}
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
                Set New Password
              </MonoText>
            </div>
          </div>
        </div>

        {/* Reset Form Card */}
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
                Create New Password
              </CardTitle>
              <StatusBadge status="idle" className="text-[8px]">
                Secure
              </StatusBadge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Password Requirements */}
            <div
              className="p-3 rounded-md border"
              style={{
                background: "rgba(0, 229, 160, 0.05)",
                borderColor: "rgba(0, 229, 160, 0.2)",
              }}
            >
              <MonoText size="xs" color="green" className="mb-2 block">
                Password Requirements:
              </MonoText>
              <ul className="space-y-1">
                <MonoText size="xs" color="muted" className="block">
                  • At least 8 characters
                </MonoText>
                <MonoText size="xs" color="muted" className="block">
                  • One uppercase letter
                </MonoText>
                <MonoText size="xs" color="muted" className="block">
                  • One lowercase letter
                </MonoText>
                <MonoText size="xs" color="muted" className="block">
                  • One number
                </MonoText>
              </ul>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                form.handleSubmit();
              }}
              className="space-y-4"
            >
              <FieldGroup>
                {/* New Password Field */}
                <form.Field
                  name="newPassword"
                  validators={{
                    onChange: ({ value }) => {
                      if (!value || value.trim() === "") {
                        return "Password is required";
                      }
                      if (value.length < 8) {
                        return "Password must be at least 8 characters";
                      }
                      return undefined;
                    },
                  }}
                >
                  {(field: any) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          New Password{" "}
                          <span className="text-destructive">*</span>
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="password"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          disabled={mutation.isPending}
                          className="h-8 font-mono text-[11px] focus:ring-2 focus:ring-opacity-30"
                          style={
                            {
                              background: "var(--surface2)",
                              borderColor: "var(--border-color)",
                              color: "var(--text-primary)",
                              "--tw-ring-color": "var(--accent-green)",
                            } as React.CSSProperties
                          }
                          placeholder="Enter new password"
                        />
                        {isInvalid && (
                          <FieldError>
                            {field.state.meta.errors.join(", ")}
                          </FieldError>
                        )}
                      </Field>
                    );
                  }}
                </form.Field>

                {/* Confirm Password Field */}
                <form.Field
                  name="confirmPassword"
                  validators={{
                    onChange: ({ value }) => {
                      if (!value || value.trim() === "") {
                        return "Please confirm your password";
                      }
                      return undefined;
                    },
                  }}
                >
                  {(field: any) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Confirm Password{" "}
                          <span className="text-destructive">*</span>
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="password"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          disabled={mutation.isPending}
                          className="h-8 font-mono text-[11px] focus:ring-2 focus:ring-opacity-30"
                          style={
                            {
                              background: "var(--surface2)",
                              borderColor: "var(--border-color)",
                              color: "var(--text-primary)",
                              "--tw-ring-color": "var(--accent-green)",
                            } as React.CSSProperties
                          }
                          placeholder="Confirm new password"
                        />
                        {isInvalid && (
                          <FieldError>
                            {field.state.meta.errors.join(", ")}
                          </FieldError>
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
              </FieldGroup>

              {/* Error Display */}
              {mutation.error && (
                <div
                  className="p-3 rounded-md"
                  style={{
                    background: "rgba(255, 71, 87, 0.15)",
                    borderColor: "rgba(255, 71, 87, 0.3)",
                    border: "1px solid",
                  }}
                >
                  <MonoText size="xs" color="danger">
                    {mutation.error.message || "Failed to reset password"}
                  </MonoText>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={mutation.isPending}
                className="w-full h-8 font-mono text-[10px] tracking-[1px] uppercase font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                style={{
                  background: "var(--accent-green)",
                  color: "var(--bg)",
                }}
              >
                {mutation.isPending ? (
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 border rounded-full animate-spin"
                      style={{
                        borderColor: "rgba(10, 12, 15, 0.3)",
                        borderTopColor: "var(--bg)",
                      }}
                    />
                    Resetting...
                  </div>
                ) : (
                  "Reset Password"
                )}
              </Button>

              {/* Back to Login */}
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate({ to: "/login" })}
                disabled={mutation.isPending}
                className="w-full h-8 font-mono text-[10px] tracking-[1px] uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                Back to Login
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <div className="mt-6 text-center">
          <MonoText size="xs" color="muted" className="leading-relaxed">
            Your password will be encrypted and stored securely.
            <br />
            For security, reset tokens expire after 1 hour.
          </MonoText>
        </div>
      </div>
    </div>
  );
}
