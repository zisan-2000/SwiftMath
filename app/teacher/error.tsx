"use client";

import Link from "next/link";

export default function TeacherError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <main className="tv7 tv7-main">
      <section className="tv7-feature">
        <h1>Could not open this workspace</h1>
        <p role="alert">Try again. If the problem continues, return to your teaching desk.</p>
        <div className="tv7-review-actions">
          <button type="button" className="tv7-primary" onClick={unstable_retry}>Try again</button>
          <Link className="tv7-secondary" href="/teacher">Teaching desk</Link>
        </div>
      </section>
    </main>
  );
}
