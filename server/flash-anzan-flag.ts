import "server-only";
import { notFound } from "next/navigation";

export function flashAnzanEnabled() {
  return process.env.FLASH_ANZAN_ENABLED === "true";
}
export function requireFlashEnabled() {
  if (!flashAnzanEnabled()) notFound();
}
