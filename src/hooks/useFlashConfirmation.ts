import React from "react";
import type { FlashConfirmationRequest } from "../app/types";

/**
 * The in-page "write this UF2?" confirmation. requestFlashConfirmation shows
 * FlashConfirmationDialog and resolves once the user answers; a newer request
 * answers the older one with false, and so does unmounting.
 */
export function useFlashConfirmation() {
  const flashConfirmationResolverRef = React.useRef<((confirmed: boolean) => void) | null>(null);
  const [flashConfirmation, setFlashConfirmation] = React.useState<FlashConfirmationRequest | null>(null);

  React.useEffect(() => {
    return () => {
      flashConfirmationResolverRef.current?.(false);
      flashConfirmationResolverRef.current = null;
    };
  }, []);

  function requestFlashConfirmation(request: Omit<FlashConfirmationRequest, "id">): Promise<boolean> {
    flashConfirmationResolverRef.current?.(false);
    return new Promise((resolve) => {
      flashConfirmationResolverRef.current = resolve;
      setFlashConfirmation({
        ...request,
        id: Date.now(),
        uf2Name: request.uf2Name.split("/").pop() ?? request.uf2Name,
        volumeName: request.volumeName ? request.volumeName.split("/").pop() ?? request.volumeName : undefined,
      });
    });
  }

  function resolveFlashConfirmation(confirmed: boolean) {
    flashConfirmationResolverRef.current?.(confirmed);
    flashConfirmationResolverRef.current = null;
    setFlashConfirmation(null);
  }

  return { flashConfirmation, requestFlashConfirmation, resolveFlashConfirmation };
}
