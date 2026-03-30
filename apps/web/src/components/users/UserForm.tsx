import { useForm } from "@tanstack/react-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldLabel,
  FieldError,
  FieldGroup,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import type { User } from "@meditrack/schema";

/**
 * UserForm Component
 *
 * Form for creating/editing user accounts using TanStack Form.
 * Follows WebHarvest design system with professional form layout.
 */

interface UserFormProps {
  user: User | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function UserForm({ user, onSuccess, onCancel }: UserFormProps) {
  const isEditing = !!user;

  // TODO: Replace with actual API calls
  const roles: Array<{ id: string; displayName: string }> = [];
  const staffMembers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  }> = [];
  const isLoading = false;

  const form = useForm({
    defaultValues: {
      username: user?.username || "",
      staffId: user?.staffId || "",
      password: "",
      confirmPassword: "",
      roleId: user?.roleId || "",
      pin: "",
      isActive: user?.isActive ?? true,
      mustChangePassword: user?.mustChangePassword ?? true,
    },
    onSubmit: async ({ value }) => {
      // Validation
      if (!value.username || !value.roleId || !value.staffId) {
        alert("Please fill in all required fields");
        return;
      }

      if (!isEditing && !value.password) {
        alert("Password is required for new users");
        return;
      }

      if (value.password && value.password !== value.confirmPassword) {
        alert("Passwords do not match");
        return;
      }

      if (value.pin && !/^\d{4,6}$/.test(value.pin)) {
        alert("PIN must be 4-6 digits");
        return;
      }

      // TODO: Implement create/update user mutation
      console.log("Submit user:", value);
      onSuccess();
    },
  });

  return (
    <FieldGroup>
      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground">
          Basic Information
        </h3>

        <form.Field
          name="username"
          validators={{
            onChange: ({ value }) =>
              !value || value.trim() === ""
                ? "Username is required"
                : undefined,
          }}
        >
          {(field: any) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>
                  Username <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="johndoe"
                  disabled={isEditing}
                  className="bg-background border-border text-foreground font-mono"
                />
                {isEditing && (
                  <p className="text-xs text-muted-foreground">
                    Username cannot be changed after creation
                  </p>
                )}
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field
          name="staffId"
          validators={{
            onChange: ({ value }) =>
              !value || value.trim() === ""
                ? "Staff member is required"
                : undefined,
          }}
        >
          {(field: any) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>
                  Staff Member <span className="text-destructive">*</span>
                </FieldLabel>
                <Select
                  name={field.name}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  disabled={isLoading}
                >
                  <SelectTrigger
                    id={field.name}
                    aria-invalid={isInvalid}
                    className="bg-background border-border text-foreground"
                    onBlur={field.handleBlur}
                  >
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {staffMembers.map((staff) => (
                      <SelectItem
                        key={staff.id}
                        value={staff.id}
                        className="text-foreground hover:bg-accent"
                      >
                        {staff.firstName} {staff.lastName} ({staff.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Link this user account to an existing staff member
                </p>
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </div>

      <Separator className="bg-border" />

      {/* Role Assignment */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground">
          Role Assignment
        </h3>

        <form.Field
          name="roleId"
          validators={{
            onChange: ({ value }) =>
              !value || value.trim() === "" ? "Role is required" : undefined,
          }}
        >
          {(field: any) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>
                  Role <span className="text-destructive">*</span>
                </FieldLabel>
                <Select
                  name={field.name}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  disabled={isLoading}
                >
                  <SelectTrigger
                    id={field.name}
                    aria-invalid={isInvalid}
                    className="bg-background border-border text-foreground"
                    onBlur={field.handleBlur}
                  >
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {roles.map((role) => (
                      <SelectItem
                        key={role.id}
                        value={role.id}
                        className="text-foreground hover:bg-accent"
                      >
                        {role.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </div>

      <Separator className="bg-border" />

      {/* Security */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Security</h3>

        {!isEditing && (
          <>
            <form.Field
              name="password"
              validators={{
                onChange: ({ value }) =>
                  !isEditing && (!value || value.length < 8)
                    ? "Password must be at least 8 characters"
                    : undefined,
              }}
            >
              {(field: any) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>
                      Password <span className="text-destructive">*</span>
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="password"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder="Minimum 8 characters"
                      className="bg-background border-border text-foreground font-mono"
                    />
                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            <form.Field
              name="confirmPassword"
              validators={{
                onChangeListenTo: ["password"],
                onChange: ({ value, fieldApi }) => {
                  const password = fieldApi.form.getFieldValue("password");
                  return value !== password
                    ? "Passwords do not match"
                    : undefined;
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
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder="Re-enter password"
                      className="bg-background border-border text-foreground font-mono"
                    />
                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>
          </>
        )}

        <form.Field
          name="pin"
          validators={{
            onChange: ({ value }) =>
              value && !/^\d{4,6}$/.test(value)
                ? "PIN must be 4-6 digits"
                : undefined,
          }}
        >
          {(field: any) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>
                  Quick Switch PIN (Optional)
                </FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="password"
                  value={field.state.value}
                  onChange={(e) =>
                    field.handleChange(e.target.value.replace(/\D/g, ""))
                  }
                  onBlur={field.handleBlur}
                  placeholder="4-6 digit PIN"
                  maxLength={6}
                  className="bg-background border-border text-foreground font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Used for quick user switching without full login
                </p>
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="mustChangePassword">
          {(field: any) => (
            <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/30">
              <div className="space-y-0.5">
                <FieldLabel htmlFor={field.name}>
                  Force Password Change
                </FieldLabel>
                <p className="text-xs text-muted-foreground">
                  User must change password on first login
                </p>
              </div>
              <Switch
                id={field.name}
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </div>
          )}
        </form.Field>
      </div>

      <Separator className="bg-border" />

      {/* Status */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Status</h3>

        <form.Field name="isActive">
          {(field: any) => (
            <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/30">
              <div className="space-y-0.5">
                <FieldLabel htmlFor={field.name}>Active Status</FieldLabel>
                <p className="text-xs text-muted-foreground">
                  Inactive users cannot log in
                </p>
              </div>
              <Switch
                id={field.name}
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
            </div>
          )}
        </form.Field>
      </div>

      {/* Actions */}
      <form.Subscribe
        selector={(state: any) => ({
          canSubmit: state.canSubmit,
          isSubmitting: state.isSubmitting,
        })}
      >
        {({
          canSubmit,
          isSubmitting,
        }: {
          canSubmit: boolean;
          isSubmitting: boolean;
        }) => (
          <div className="flex gap-3 pt-4">
            <Button
              onClick={() => form.handleSubmit()}
              disabled={!canSubmit || isSubmitting || isLoading}
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting
                ? "Saving..."
                : isEditing
                  ? "Update User"
                  : "Create User"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting || isLoading}
              className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/90 border-border"
            >
              Cancel
            </Button>
          </div>
        )}
      </form.Subscribe>
    </FieldGroup>
  );
}
