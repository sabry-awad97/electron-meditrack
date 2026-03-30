import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import type { WindowAction, WindowControlResponse } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to control window actions (minimize, maximize, close)
 * @returns Mutation result for window control operations
 */
export function useWindowControl(): UseMutationResult<
  WindowControlResponse,
  Error,
  WindowAction
> {
  return useMutation({
    mutationFn: (action: WindowAction) => orpc.controlWindow.call(action),
    onError: (error) => {
      console.error("Window control error:", error);
    },
  });
}
