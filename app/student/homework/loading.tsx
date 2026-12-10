import { Skeleton } from "@/components/ui/skeleton";

export default function HomeworkLoading() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4 p-4 sm:p-6" role="status">
      <span className="sr-only">Loading homework assignments…</span>
      <div aria-hidden="true" className="grid gap-4">
        <Skeleton className="h-8 w-36 motion-reduce:animate-none" />
        <div className="grid gap-3 rounded-2xl border border-border bg-card p-4">
          <Skeleton className="h-7 w-3/4 motion-reduce:animate-none" />
          <Skeleton className="h-9 w-full motion-reduce:animate-none" />
          <Skeleton className="h-12 w-full motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
