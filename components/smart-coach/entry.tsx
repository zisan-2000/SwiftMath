import Link from "next/link";
import { ChevronRight } from "lucide-react";

export async function CoachEntry({
  studentId,
  instituteId,
}: {
  studentId: string;
  instituteId: string;
}) {
  const { learner } = await import("@/server/smart-coach");
  const data = await learner({ studentId, instituteId });
  if (!data) return null;
  const { next, completed } = data.report;
  return (
    <Link
      lang="bn"
      href="/student/smart-coach"
      prefetch={false}
      className="flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-4"
    >
      <svg
        width="58"
        height="58"
        viewBox="0 0 60 60"
        aria-hidden
        className="shrink-0"
      >
        <rect
          x="3"
          y="4"
          width="54"
          height="52"
          rx="8"
          fill="#eee7fa"
          stroke="#493960"
          strokeWidth="4"
        />
        <path d="M20 6v48M40 6v48M4 22h52" stroke="#493960" strokeWidth="3" />
        {[20, 40].map((x) => (
          <g key={x}>
            <ellipse
              cx={x}
              cy={x === 40 ? 16 : 12}
              rx="8"
              ry="4.5"
              fill="#be6118"
            />
            {[0, 1, 2, 3].map((y) => (
              <ellipse
                key={y}
                cx={x}
                cy={y * 6 + (x === 40 && y < 2 ? 27 : 33)}
                rx="8"
                ry="2.7"
                fill="#207569"
              />
            ))}
          </g>
        ))}
      </svg>
      <span className="min-w-0">
        <small lang="en">Smart Abacus Coach</small>
        <strong className="block text-lg">{next.title}</strong>
        <small className="block">
          ধাপ {(next.index + 1).toLocaleString("bn-BD")} · {next.status}
        </small>
        {completed ? "শেখা চালিয়ে যাও" : "আজকের অভিযান শুরু করো"}
      </span>
      <ChevronRight className="ml-auto shrink-0" aria-hidden />
    </Link>
  );
}
