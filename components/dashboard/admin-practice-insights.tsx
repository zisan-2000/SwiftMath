"use client";

import { useId, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartNoAxesCombined } from "lucide-react";
import type { InstitutePracticeAnalytics } from "@/server/analytics";
import { practiceDaySeries } from "@/lib/dashboard-insights";
import { MeasuredChart } from "@/components/ui/measured-chart";
import { DashboardLink } from "./dashboard-primitives";

export function AdminPracticeInsights({
  practice,
  canViewReports,
}: {
  practice: InstitutePracticeAnalytics;
  canViewReports: boolean;
}) {
  const [view, setView] = useState<"sessions" | "passRate">("sessions");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const gradient = useId().replace(/:/g, "");
  const days = practiceDaySeries(practice.daily);
  const peak = Math.max(1, ...days.map((day) => day.sessions));
  const activeDays = days.filter((day) => day.sessions > 0).length;
  const selected = days.find((day) => day.date === selectedDate);
  const total = selected?.sessions ?? practice.totalSessions;
  const passed = selected?.passed ?? practice.passedSessions;
  const rate = total ? Math.round((passed / total) * 100) : null;
  return (
    <section
      className="executive-analytics"
      aria-labelledby="admin-practice-heading"
    >
      <div className="executive-chart">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="admin-practice-heading" className="text-lg font-semibold tracking-tight">
              Practice trends
            </h2>
            <p className="dashboard-caption">Standard practice · last 7 days</p>
          </div>
          <div
            className="insight-switch"
            role="group"
            aria-label="Chart metric"
          >
            {(
              [
                ["sessions", "Sessions"],
                ["passRate", "Pass rate"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => setView(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {practice.totalSessions > 0 && <div className="chart-series-key">
          <span>
            <i className="bg-[var(--admin-plot)]" />
            {view === "sessions" ? "Finished attempts" : "Daily pass rate"}
          </span>
          {view === "sessions" && (
            <span>
              <i className="bg-[var(--admin-positive)]" />
              Passed attempts
            </span>
          )}
        </div>}
        {practice.totalSessions > 0 ? (
          <MeasuredChart
            label={
              view === "sessions"
                ? "Daily finished and passed timed practice sessions"
                : "Daily practice pass rate; days without attempts have no percentage"
            }
          >
            <AreaChart
              data={days}
              margin={{ top: 22, right: 12, left: -20, bottom: 0 }}
              accessibilityLayer
            >
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--admin-plot)"
                    stopOpacity={0.22}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--admin-plot)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="3 5"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                domain={view === "passRate" ? [0, 100] : [0, "auto"]}
                unit={view === "passRate" ? "%" : ""}
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  color: "var(--foreground)",
                  fontSize: 12,
                }}
                labelFormatter={(_, payload) =>
                  payload[0]?.payload?.date ?? "Practice day"
                }
                formatter={(value, name) => [
                  view === "passRate" ? `${value}%` : value,
                  name,
                ]}
              />
              <Area
                type="monotone"
                dataKey={view}
                name={view === "sessions" ? "Finished sessions" : "Pass rate"}
                stroke="var(--admin-plot)"
                fill={`url(#${gradient})`}
                strokeWidth={2.5}
                isAnimationActive={false}
                connectNulls={false}
                dot={view === "passRate" ? { r: 3, fill: "var(--admin-plot)" } : false}
              />
              {view === "sessions" && (
                <Area
                  type="monotone"
                  dataKey="passed"
                  name="Passed sessions"
                  stroke="var(--admin-positive)"
                  fill="transparent"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              )}
            </AreaChart>
          </MeasuredChart>
        ) : (
          <div className="executive-empty">
            <ChartNoAxesCombined
              className="size-8 text-primary"
              aria-hidden="true"
            />
            <h3>No practice sessions yet</h3>
            <p>
              Invite your students to finish a timed practice. Their activity
              will appear here.
            </p>
          </div>
        )}
        {practice.totalSessions > 0 && <div
          className="analytics-day-selector"
          role="group"
          aria-label="Inspect a practice day"
        >
          {days.map((day) => (
            <button
              type="button"
              key={day.date}
              aria-pressed={selectedDate === day.date}
              onClick={() => setSelectedDate((date) => date === day.date ? null : day.date)}
            >
              <span>{day.label}</span>
              <strong>{day.sessions}</strong>
              <span className="sr-only"> finished sessions on <time dateTime={day.date}>{day.date}</time></span>
              <span
                className="day-volume"
                aria-hidden="true"
                style={{
                  height: `${(day.sessions / peak) * 18}px`,
                }}
              />
            </button>
          ))}
        </div>}
      </div>
      <aside
        className="executive-outcomes"
        aria-label="Practice outcome breakdown"
      >
        <h3 className="text-sm font-semibold">Attempt outcomes</h3>
        <div aria-live="polite">
          <p className="mt-3 text-xs text-muted-foreground">
            {selected ? `${selected.label} · ${selected.date}` : "All 7 days"}
          </p>
          <strong className="outcome-value">
            {rate == null ? "—" : `${rate}%`}
          </strong>
          <p className="dashboard-caption">{total ? "of finished attempts passed" : "No finished attempts"}</p>
          <div
            className="outcome-bar"
            role="img"
            aria-label={`${passed} passed, ${Math.max(0, total - passed)} did not pass`}
          >
            <span style={{ width: `${rate ?? 0}%`, background: "var(--admin-positive)" }} />
          </div>
          <dl className="outcome-list">
            <div>
              <dt>
                <i className="bg-success" />
                Passed
              </dt>
              <dd>{passed}</dd>
            </div>
            <div>
              <dt>
                <i className="bg-primary/20" />
                Did not pass
              </dt>
              <dd>{Math.max(0, total - passed)}</dd>
            </div>
            <div>
              <dt>Finished attempts</dt>
              <dd>{total}</dd>
            </div>
            {!selected && total > 0 && (
              <>
                <div>
                  <dt>Average accuracy</dt>
                  <dd>{practice.avgAccuracy}%</dd>
                </div>
                <div>
                  <dt>Active practice days</dt>
                  <dd>{activeDays} / {days.length}</dd>
                </div>
              </>
            )}
          </dl>
        </div>
        <div className="executive-outcome-footer">
          {selected && (
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              className="dashboard-text-link mt-3"
            >
              Reset to full week
            </button>
          )}
          <div className="mt-4">
            <DashboardLink
              href={canViewReports ? "/admin/reports" : "/admin/students"}
            >
              {canViewReports ? "Explore reports" : "View students"}
            </DashboardLink>
          </div>
        </div>
      </aside>
    </section>
  );
}
