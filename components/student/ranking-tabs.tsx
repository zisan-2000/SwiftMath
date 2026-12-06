import Link from "next/link";

import {
  DEFAULT_GLOBAL_RANKING_STEP,
  globalRankingHref,
} from "@/lib/global-ranking";
import {
  GLOBAL_ELITE_RANKING_LABEL,
  INSTITUTE_RANKING_LABEL,
} from "@/lib/ranking";
import { Globe2, Landmark } from "lucide-react";

interface RankingTabsProps {
  active: "institute" | "global";
}

/** Switch between the main institute board and the bonus global elite board. */
export function RankingTabs({ active }: RankingTabsProps) {
  const tabs = [
    {
      id: "institute" as const,
      label: INSTITUTE_RANKING_LABEL,
      icon: Landmark,
      href: "/student/ranking",
    },
    {
      id: "global" as const,
      label: GLOBAL_ELITE_RANKING_LABEL,
      icon: Globe2,
      href: globalRankingHref(DEFAULT_GLOBAL_RANKING_STEP),
    },
  ];

  return (
      <nav className="ranking-scope-nav" aria-label="Ranking scope">
        {tabs.map(({ icon: Icon, ...tab }) => (
          <Link
            key={tab.id}
            href={tab.href}
            prefetch={false}
            aria-current={active === tab.id ? "page" : undefined}
          >
            <Icon size={17} aria-hidden="true" /> {tab.label}
          </Link>
        ))}
      </nav>
  );
}
