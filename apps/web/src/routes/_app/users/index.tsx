import { createFileRoute } from "@tanstack/react-router";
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
import { UserManagement } from "@/components/users/UserManagement";

/**
 * User Management Route
 *
 * Admin interface for managing user accounts, roles, and permissions.
 * Follows WebHarvest design system with established Page layout pattern.
 */

export const Route = createFileRoute("/_app/users/")({
  component: UserManagementPage,
});

function UserManagementPage() {
  return (
    <Page
      title="PharmaCare — User Management"
      subtitle="Accounts & Permissions"
      statusBar={
        <StatusBar>
          <StatusBar.Left>
            <StatusBar.Item icon="👥" label="Users" />
            <StatusBar.Item icon="✓" label="Active" value={12} color="green" />
            <StatusBar.Item icon="⏸" label="Inactive" value={3} />
          </StatusBar.Left>
          <StatusBar.Right>
            <StatusBar.Item icon="🔐" label="Roles" value={4} />
            <StatusBar.Item icon="🔑" label="Permissions" value={24} />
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
        <UserManagement />
      </Page.Content>
    </Page>
  );
}
