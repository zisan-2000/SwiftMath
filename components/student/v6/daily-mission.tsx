import Link from "next/link";
import { ArrowUpRight, Check, Target } from "lucide-react";
import type { ReactNode } from "react";

import { ProgressRing } from "./progress-ring";

export function DailyMission({ resultId, canPractise }: {
  resultId: string | null;
  canPractise: boolean;
}) {
  const complete = Boolean(resultId);
  const MissionIcon = complete ? Check : Target;
  let action: ReactNode = null;
  if (resultId) action = <Link className="v6-text-action" href={`/student/practice/${resultId}`}>Review result <ArrowUpRight aria-hidden="true" /></Link>;
  else if (canPractise) action = <a className="v6-text-action" href="#pending-exam">Continue learning <ArrowUpRight aria-hidden="true" /></a>;

  return (
    <section className="v6-mission" aria-labelledby="v6-mission-title" data-complete={complete}>
      <div>
        <h2 id="v6-mission-title"><MissionIcon aria-hidden="true" /> Today’s mission</h2>
        <p className="v6-mission-goal">{complete ? "You completed a Standard Practice set." : "Complete one Standard Practice set."}</p>
        <p>{complete ? "Mission complete" : "Resets at midnight, Dhaka time"}</p>
        {action}
      </div>
      <ProgressRing compact label="Daily mission progress" value={complete ? 100 : 0} />
    </section>
  );
}
