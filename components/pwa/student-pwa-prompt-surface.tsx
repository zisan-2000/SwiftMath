"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function StudentPwaPromptSurface({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (/^\/student\/(?:practice\/[^/]+|flash-anzan\/(?:prepare\/)?[^/]+)\/?$/.test(pathname ?? "")) return null;
  return children;
}
