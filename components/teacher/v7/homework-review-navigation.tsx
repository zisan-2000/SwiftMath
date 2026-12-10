"use client";

import Link from "next/link";
import { useEffect, useRef, type ComponentProps } from "react";

const scrollKey = "teacherHomeworkReviewScroll";

export function TeacherReviewLink(props: Pick<ComponentProps<typeof Link>, "href" | "className" | "aria-current" | "children">) {
  return (
    <Link {...props} onNavigate={() => {
      // Save the offset on the entry we are leaving before a shorter review replaces it.
      window.history.replaceState({ ...window.history.state, [scrollKey]: window.scrollY }, "");
    }} />
  );
}

export function TeacherReviewScroll({ requestedReview }: { requestedReview?: string }) {
  const activeReview = useRef(requestedReview);
  const pending = useRef<{ review: string | undefined; top: number } | null>(null);

  useEffect(() => {
    const pathname = window.location.pathname;
    function restoreOnPop(event: PopStateEvent) {
      pending.current = null;
      if (window.location.pathname !== pathname) return;
      const review = new URLSearchParams(window.location.search).get("review") ?? undefined;
      const top = event.state?.[scrollKey];
      if (activeReview.current !== review && typeof top === "number" && Number.isFinite(top) && top >= 0) {
        pending.current = { review, top };
      }
    }
    window.addEventListener("popstate", restoreOnPop);
    return () => window.removeEventListener("popstate", restoreOnPop);
  }, []);

  useEffect(() => {
    activeReview.current = requestedReview;
    if (!pending.current || pending.current.review !== requestedReview) return;
    const { top } = pending.current;
    pending.current = null;
    const frame = window.requestAnimationFrame(() => window.scrollTo({ top, behavior: "instant" }));
    return () => window.cancelAnimationFrame(frame);
  }, [requestedReview]);

  return null;
}
