"use client";

import { Button } from "@/components/ui/button";

export default function RankingError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <div className="atelier-theme ranking-route-message">
      <h1>Rankings are temporarily unavailable</h1>
      <p role="alert">We couldn’t load your standings. Please try again.</p>
      <Button onClick={unstable_retry}>Reload standings</Button>
    </div>
  );
}
