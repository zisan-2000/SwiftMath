"use client";

import { useEffect } from "react";

export function ClearPracticeDraft({ draftKey }: { draftKey: string }) {
  useEffect(() => {
    try {
      sessionStorage.removeItem(draftKey);
    } catch {
      // Storage can be blocked.
    }
  }, [draftKey]);
  return null;
}
