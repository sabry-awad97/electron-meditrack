import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AlertCircle, Key, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@meditrack/hooks";
import { useAuthToken } from "@/hooks/useAuthToken";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Page, PageHeader, StatusBar } from "@/components/layout";

export const Route = createFileRoute("/_app/change-password")({
  component: ChangePasswordPage,
});

/**
 * Change Password Page
 *
 * Allows users to change their password.
 * Shows a warning banner when user.mustChangePassword === true.
 */
function ChangePasswordPage() {
  const { token } = useAuthToken();
  const { user } = useAuth(token || undefined);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsLoading(true);
    try {
      // TODO: Call API to change password
      // await orpc.users.changePassword.call({ currentPassword, newPassword });
      toast.success("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error("Failed to change password", {
        description:
          error instanceof Error ? error.message : "An error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Page title="Change Password">
      <Page.Content>
        <PageHeader title="Change Password" />

        <div className="max-w-2xl">
          {/* Warning Banner - Shows when mustChangePassword is true */}
          {user?.mustChangePassword && (
            <Alert className="mb-6 bg-yellow-500/10 border-yellow-500/30">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              <AlertDescription className="font-mono text-[10px] text-yellow-500">
                Your administrator requires you to change your password before
                continuing.
              </AlertDescription>
            </Alert>
          )}

          <Card className="bg-[#0d1014] border-border">
            <CardHeader>
              <CardTitle className="font-mono text-[10px] text-foreground flex items-center gap-2">
                <Key className="w-4 h-4" />
                Change Your Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="currentPassword"
                    className="font-mono text-[10px]"
                  >
                    Current Password
                  </Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="font-mono text-[10px]"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="newPassword"
                    className="font-mono text-[10px]"
                  >
                    New Password
                  </Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="font-mono text-[10px]"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="confirmPassword"
                    className="font-mono text-[10px]"
                  >
                    Confirm New Password
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="font-mono text-[10px]"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="font-mono text-[10px] bg-green-500 text-black hover:bg-green-600"
                >
                  {isLoading && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  Change Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </Page.Content>

      <StatusBar>
        <StatusBar.Left>
          <StatusBar.Item icon="🔐" label="Security" />
        </StatusBar.Left>
      </StatusBar>
    </Page>
  );
}
