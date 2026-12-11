"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  Building2,
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Layers,
  ArrowUpRight,
  Check,
  Trophy,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  formatNotificationTimestamp,
  formatNotificationTypeLabel,
  getNotificationTypePresentation,
  type NotificationIconKey,
} from "@/lib/notifications";
import type { NotificationListItem } from "@/lib/notifications";
import { markNotificationReadAction } from "@/app/notifications/actions";
import { Badge } from "@/components/ui/badge";
import { formatDhakaDateTime, formatDhakaRecentTime } from "@/lib/dhaka-date-time";

const ICONS: Record<NotificationIconKey, LucideIcon> = {
  exam: ClipboardCheck,
  level: Layers,
  student: UserPlus,
  bank: BookOpen,
  curriculum: BookOpen,
  platform: Building2,
  alert: AlertTriangle,
};

/** Notification row that marks read when opened. */
export function NotificationRow({
  item,
  compact = false,
  studentInbox = false,
  studentTime = false,
  teacherInbox = false,
  onRead,
  previewAt,
  onNavigate,
}: {
  item: NotificationListItem;
  compact?: boolean;
  studentInbox?: boolean;
  studentTime?: boolean;
  teacherInbox?: boolean;
  onRead?: () => void;
  previewAt?: number;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const unread = item.readAt === null;
  const presentation = getNotificationTypePresentation(item.type);
  const Icon = ICONS[presentation.icon];

  function handleNavigate() {
    if (!unread || pending) return;
    startTransition(async () => {
      try {
        await markNotificationReadAction(item.id);
        onRead?.();
        router.refresh();
      } catch {
        toast.error("Couldn’t mark this notification as read. Try again.");
      }
    });
  }

  if (studentInbox) {
    const StudentIcon = item.type === "LEVEL_UP" ? Trophy : Icon;
    return (
      <div className="v6-inbox-row" data-unread={unread} data-tone={presentation.icon}>
        <span className="v6-icon-tile"><StudentIcon aria-hidden="true" /></span>
        <div className="v6-inbox-copy">
          <div className="v6-inbox-meta">
            <span>{formatNotificationTypeLabel(item.type)}</span>
            {unread && <span className="v6-inbox-new">Unread</span>}
          </div>
          <Link href={item.href} onClick={handleNavigate} className="v6-inbox-destination">
            {item.title} <ArrowUpRight aria-hidden="true" />
          </Link>
          <p>{item.body}</p>
          <time dateTime={item.createdAt.toISOString()}>{formatDhakaDateTime(item.createdAt)}</time>
        </div>
        {unread && <button className="v6-icon-action" type="button" disabled={pending} aria-busy={pending}
          aria-label={`Mark “${item.title}” as read`} onClick={handleNavigate} title="Mark as read">
          <Check aria-hidden="true" />
        </button>}
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={handleNavigate}
      onNavigate={onNavigate}
      data-preview-unread={previewAt !== undefined ? unread : undefined}
      data-teacher-unread={teacherInbox ? unread : undefined}
      className={cn(
        "block transition-colors hover:bg-accent/50",
        compact ? "px-3 py-2.5" : "px-5 py-4",
        pending && "opacity-70",
        unread && !compact && "bg-primary/5",
      )}
    >
      <div className="flex gap-3 sm:gap-4">
        <span
          className={cn(
            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            presentation.accentClass,
          )}
          aria-hidden
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                {unread && (
                  <span
                    className="size-2 shrink-0 rounded-full bg-primary"
                    aria-hidden
                  />
                )}
                {(previewAt !== undefined || teacherInbox) && unread && <span className="sr-only">Unread</span>}
                <p
                  className={cn(
                    "text-sm text-foreground",
                    unread && "font-medium",
                  )}
                >
                  {item.title}
                </p>
              </div>
              <p
                className={cn(
                  "text-sm text-muted-foreground",
                  compact && "line-clamp-2",
                )}
              >
                {item.body}
              </p>
              <time
                className="text-xs text-muted-foreground"
                dateTime={item.createdAt.toISOString()}
                title={previewAt !== undefined ? formatDhakaDateTime(item.createdAt) : undefined}
              >
                {previewAt !== undefined ? formatDhakaRecentTime(item.createdAt, previewAt) :
                  studentTime ? formatDhakaDateTime(item.createdAt) : formatNotificationTimestamp(item.createdAt)}
              </time>
            </div>
            {!compact && (
              <Badge variant="secondary" className="shrink-0">
                {formatNotificationTypeLabel(item.type)}
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
