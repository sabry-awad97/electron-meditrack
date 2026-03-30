import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PinPad } from "./PinPad";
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
import {
  useQuickSwitch,
  useBranchSelectOptions,
  useIPAddress,
  useDeviceInfo,
  authQueryKeys,
} from "@meditrack/hooks";
import { useAuthToken } from "@/hooks/useAuthToken";

/**
 * QuickSwitchForm Component
 *
 * Form for PIN-based user switching.
 * Uses TanStack Form for state management and validation.
 *
 * @param onSuccess - Callback when quick switch succeeds
 * @param onCancel - Callback when form is cancelled
 */

interface QuickSwitchFormProps {
  onSuccess: () => void;
}

export function QuickSwitchForm({ onSuccess }: QuickSwitchFormProps) {
  const queryClient = useQueryClient();
  const { token: currentToken, setToken } = useAuthToken();
  const quickSwitchMutation = useQuickSwitch();
  const { data: branchOptions, isLoading: branchesLoading } =
    useBranchSelectOptions();
  const { data: ipInfo } = useIPAddress();
  const { data: deviceInfo } = useDeviceInfo();

  const form = useForm({
    defaultValues: {
      pin: "",
      branchId: "",
    },
    onSubmit: async ({
      value,
    }: {
      value: { pin: string; branchId: string };
    }) => {
      if (!currentToken) {
        return;
      }

      try {
        console.log("🔄 Quick Switch Attempt:", {
          pinLength: value.pin.length,
          branchId: value.branchId,
          deviceInfo: {
            deviceId: deviceInfo?.deviceId || null,
            deviceName: deviceInfo?.deviceName || null,
            ipAddress: ipInfo?.ipAddress || null,
          },
        });

        const result = await quickSwitchMutation.mutateAsync({
          pin: value.pin,
          currentToken,
          branchId: value.branchId,
          deviceInfo: {
            deviceId: deviceInfo?.deviceId || null,
            deviceName: deviceInfo?.deviceName || null,
            ipAddress: ipInfo?.ipAddress || null,
            userAgent: navigator.userAgent,
          },
        });

        console.log("✅ Quick Switch Successful:", {
          userId: result.user.id,
          username: result.user.username,
          role: result.user.role,
          sessionId: result.session.id,
        });

        // Update token
        setToken(result.token);

        // Invalidate all auth queries to refetch with new token
        await queryClient.invalidateQueries({ queryKey: authQueryKeys.all });

        // Call success callback
        onSuccess();
      } catch (error: any) {
        console.error("❌ Quick Switch Failed:", error);
        // Clear PIN on error
        form.setFieldValue("pin", "");
      }
    },
  });

  return (
    <FieldGroup>
      {/* Branch Selection */}
      <form.Field
        name="branchId"
        validators={{
          onChange: ({ value }) =>
            !value || value.trim() === ""
              ? "Please select a branch"
              : undefined,
        }}
      >
        {(field: any) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;
          return (
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={field.name}>Branch Location</FieldLabel>
              <Select
                name={field.name}
                value={field.state.value}
                onValueChange={field.handleChange}
                disabled={branchesLoading || quickSwitchMutation.isPending}
              >
                <SelectTrigger
                  id={field.name}
                  aria-invalid={isInvalid}
                  className="h-8 font-mono text-[11px]"
                  onBlur={field.handleBlur}
                >
                  <SelectValue placeholder="Select branch location" />
                </SelectTrigger>
                <SelectContent>
                  {branchesLoading ? (
                    <SelectItem value="" disabled>
                      Loading branches...
                    </SelectItem>
                  ) : (
                    branchOptions?.map((branch) => (
                      <SelectItem
                        key={branch.id}
                        value={branch.value}
                        className="font-mono text-[11px]"
                      >
                        {branch.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          );
        }}
      </form.Field>

      {/* PIN Pad */}
      <form.Field
        name="pin"
        validators={{
          onChange: ({ value }) =>
            value.length < 4
              ? "PIN must be at least 4 digits"
              : value.length > 6
                ? "PIN must be at most 6 digits"
                : !/^\d*$/.test(value)
                  ? "PIN must contain only digits"
                  : undefined,
        }}
      >
        {(field: any) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;
          return (
            <Field data-invalid={isInvalid}>
              <PinPad
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
                onSubmit={() => form.handleSubmit()}
                maxLength={6}
                error={field.state.meta.errors[0]}
                disabled={quickSwitchMutation.isPending}
              />
            </Field>
          );
        }}
      </form.Field>

      {/* Submit Button */}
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
          <Button
            onClick={() => form.handleSubmit()}
            disabled={!canSubmit || isSubmitting || branchesLoading}
            className="w-full h-9 font-mono text-[10px] tracking-[1px] uppercase font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            style={{
              background: "var(--accent-green)",
              color: "var(--bg)",
            }}
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 border rounded-full animate-spin"
                  style={{
                    borderColor: "rgba(10, 12, 15, 0.3)",
                    borderTopColor: "var(--bg)",
                  }}
                />
                Switching User...
              </div>
            ) : (
              "Switch User"
            )}
          </Button>
        )}
      </form.Subscribe>
    </FieldGroup>
  );
}
