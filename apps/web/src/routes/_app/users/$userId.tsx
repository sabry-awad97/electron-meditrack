import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Edit, Key, Shield, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MonoText, StatusBadge } from "@/components/primitives";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import {
  Page,
  AppSidebar,
  MainNavigation,
  ToolsNavigation,
  PageHeader,
  PageHeaderAction,
  StatusBar,
} from "@/components/layout";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import type { User } from "@meditrack/schema";

/**
 * User Detail Route
 *
 * Displays detailed information about a specific user.
 * Follows WebHarvest design system with established Page layout pattern.
 */

export const Route = createFileRoute("/_app/users/$userId")({
  component: UserDetailPage,
});

function UserDetailPage() {
  const { userId } = Route.useParams();
  const navigate = Route.useNavigate();

  // TODO: Replace with actual API call
  const user: User | null = null;
  const isLoading = false;

  if (isLoading) {
    return (
      <Page title="PharmaCare — Loading User">
        <Page.Left>
          <AppSidebar
            sections={[
              { title: "Modules", items: <MainNavigation /> },
              { title: "Tools", items: <ToolsNavigation /> },
            ]}
            footer={<ProfileDropdown />}
          />
        </Page.Left>
        <Page.Content>
          <div className="flex items-center justify-center h-full">
            <div className="text-muted-foreground">Loading user details...</div>
          </div>
        </Page.Content>
      </Page>
    );
  }

  if (!user) {
    return (
      <Page title="PharmaCare — User Not Found">
        <Page.Left>
          <AppSidebar
            sections={[
              { title: "Modules", items: <MainNavigation /> },
              { title: "Tools", items: <ToolsNavigation /> },
            ]}
            footer={<ProfileDropdown />}
          />
        </Page.Left>
        <Page.Content>
          <div className="flex flex-col items-center justify-center h-full">
            <Shield className="w-16 h-16 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold text-foreground">
              User not found
            </h2>
            <p className="text-sm text-muted-foreground mt-2">
              The user you're looking for doesn't exist or has been deleted.
            </p>
            <Button
              onClick={() => navigate({ to: "/users" })}
              className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Users
            </Button>
          </div>
        </Page.Content>
      </Page>
    );
  }

  return <UserDetailContent user={user} navigate={navigate} userId={userId} />;
}

function UserDetailContent({
  user,
  navigate,
  userId,
}: {
  user: User;
  navigate: any;
  userId: string;
}) {
  const fullName = user.staff
    ? `${user.staff.firstName} ${user.staff.lastName}`
    : "Unknown";

  return (
    <Page
      title={`PharmaCare — ${fullName}`}
      subtitle="User Details"
      statusBar={
        <StatusBar>
          <StatusBar.Left>
            <StatusBar.Item icon="👤" label="User Details" />
            <StatusBar.Item
              icon={user.isActive ? "✓" : "⏸"}
              label={user.isActive ? "Active" : "Inactive"}
              color={user.isActive ? "green" : undefined}
            />
            {user.lockedUntil && new Date(user.lockedUntil) > new Date() && (
              <StatusBar.Item icon="🔒" label="Locked" color="red" />
            )}
          </StatusBar.Left>
          <StatusBar.Right>
            <StatusBar.Item
              icon="🔑"
              label={user.userRole?.displayName || "No Role"}
            />
            <StatusBar.Item icon="📅" label={`ID: ${userId.slice(0, 8)}`} />
            <StatusBar.Item icon="⚡" label="System" color="green" />
          </StatusBar.Right>
        </StatusBar>
      }
    >
      <Page.Left>
        <AppSidebar
          sections={[
            {
              title: "Modules",
              items: <MainNavigation />,
            },
            {
              title: "Tools",
              items: <ToolsNavigation />,
            },
          ]}
          footer={<ProfileDropdown />}
        />
      </Page.Left>

      <Page.Content>
        <PageHeader
          title={fullName}
          subtitle={`@${user.username}`}
          actions={
            <>
              <PermissionGuard permission="user:reset_password">
                <PageHeaderAction variant="outline">
                  <Key className="w-4 h-4 mr-2" />
                  Reset Password
                </PageHeaderAction>
              </PermissionGuard>
              <PermissionGuard permission="user:update">
                <PageHeaderAction variant="default">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit User
                </PageHeaderAction>
              </PermissionGuard>
            </>
          }
        />

        <div className="p-6 space-y-6">
          {/* Back Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: "/users" })}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Users
          </Button>

          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Role
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge
                  variant={
                    user.userRole?.name === "ADMIN"
                      ? "default"
                      : user.userRole?.name === "MANAGER"
                        ? "secondary"
                        : "outline"
                  }
                  className="font-mono"
                >
                  {user.userRole?.displayName || "No Role"}
                </Badge>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Branch
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground">Not Available</span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-2">
                  <StatusBadge status={user.isActive ? "running" : "idle"}>
                    {user.isActive ? "Active" : "Inactive"}
                  </StatusBadge>
                  {user.lockedUntil &&
                    new Date(user.lockedUntil) > new Date() && (
                      <StatusBadge status="error">Locked</StatusBadge>
                    )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Details */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">User Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Full Name</Label>
                  <p className="text-foreground mt-1">{fullName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Username</Label>
                  <MonoText className="text-foreground mt-1">
                    @{user.username}
                  </MonoText>
                </div>
                <div>
                  <Label className="text-muted-foreground">Email</Label>
                  <p className="text-foreground mt-1">
                    {user.staff?.email || "Not provided"}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">
                    Quick Switch PIN
                  </Label>
                  <p className="text-foreground mt-1">
                    {user.pin ? "Configured" : "Not configured"}
                  </p>
                </div>
              </div>

              <Separator className="bg-border" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Created At</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <MonoText className="text-foreground">
                      {new Date(user.createdAt).toLocaleString()}
                    </MonoText>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Last Login</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <MonoText className="text-foreground">
                      {user.lastLogin
                        ? new Date(user.lastLogin).toLocaleString()
                        : "Never"}
                    </MonoText>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">
                    Failed Login Attempts
                  </Label>
                  <p className="text-foreground mt-1">
                    {user.failedLoginAttempts || 0}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">
                    Must Change Password
                  </Label>
                  <p className="text-foreground mt-1">
                    {user.mustChangePassword ? "Yes" : "No"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Permissions */}
          <PermissionGuard permission="permission:read">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Permissions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    Loading permissions...
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </PermissionGuard>
        </div>
      </Page.Content>
    </Page>
  );
}

function Label({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`text-xs font-medium ${className}`}>{children}</div>;
}
