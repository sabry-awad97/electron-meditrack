import { NavItem, SidebarButton } from "./AppSidebar";

export function MainNavigation() {
  return (
    <>
      <NavItem
        to="/"
        icon="🏠"
        label="Dashboard"
        status="idle"
        statusLabel="idle"
      />
      <NavItem
        to="/pos"
        icon="💳"
        label="Point of Sale"
        status="idle"
        statusLabel="idle"
      />
      <NavItem
        to="/inventory"
        icon="📦"
        label="Inventory"
        status="idle"
        statusLabel="idle"
      />
      <NavItem
        to="/users"
        icon="👥"
        label="User Management"
        status="idle"
        statusLabel="idle"
      />
    </>
  );
}

export function ToolsNavigation() {
  return <>{/* Tools will be added as features are implemented */}</>;
}
