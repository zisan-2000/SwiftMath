import { useEffect, useRef, type PointerEvent } from "react";
import { bn, places, rod, type correction } from "@/lib/smart-coach/abacus";
import s from "./coach.module.css";

type Gesture = { id: number; y: number; p: number; bead: number };
export function Abacus({
  value,
  rods,
  guide,
  reading,
  onMove,
}: {
  reading?: boolean;
  value: number;
  rods: number;
  guide?: ReturnType<typeof correction>;
  onMove?: (place: number, bead: number, engage?: boolean) => void;
}) {
  const drag = useRef<Gesture | null>(null);
  useEffect(() => {
    const cancel = () => {
      drag.current = null;
    };
    window.addEventListener("resize", cancel);
    return () => window.removeEventListener("resize", cancel);
  }, []);
  function finish(e: PointerEvent<HTMLButtonElement>) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    const distance = e.clientY - g.y;
    onMove?.(
      g.p,
      g.bead,
      Math.abs(distance) < 8
        ? undefined
        : g.bead === 0
          ? distance > 0
          : distance < 0,
    );
  }
  return (
    <div className={s.frame} role="group" aria-label="অ্যাবাকাস">
      {Array.from({ length: rods }, (_, i) => {
        const p = rods - i - 1;
        const { upper, lower } = rod(value, p);
        return (
          <div key={p} className={s.rod}>
            <span className={s.place}>{places[p]}</span>
            {[0, 1, 2, 3, 4].map((bead) => {
              const active = bead === 0 ? upper : lower >= bead;
              const marked = guide?.p === p && guide.bead === bead;
              const y =
                bead === 0
                  ? active
                    ? 0.8
                    : 0
                  : 2 + bead - 1 + (active ? 0 : 0.92);
              const label =
                places[p] +
                " • " +
                (bead === 0
                  ? "ওপরের গুটি, মান " + bn(5 * 10 ** p)
                  : "নিচের গুটি " + bn(bead) + ", মান " + bn(10 ** p));
              return (
                <button
                  key={bead}
                  className={s.bead}
                  type="button"
                  disabled={!onMove}
                  aria-label={label}
                  aria-pressed={active}
                  data-reading={(reading && active) || undefined}
                  data-guide={marked || undefined}
                  data-bead={bead}
                  data-place={p}
                  style={{ transform: "translateY(" + y * 100 + "%)" }}
                  onPointerDown={(e) => {
                    if (!e.isPrimary || e.button !== 0 || drag.current) return;
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      return;
                    }
                    drag.current = { id: e.pointerId, y: e.clientY, p, bead };
                  }}
                  onPointerCancel={(e) => {
                    if (drag.current?.id === e.pointerId) drag.current = null;
                  }}
                  onLostPointerCapture={(e) => {
                    if (drag.current?.id === e.pointerId) drag.current = null;
                  }}
                  onPointerUp={finish}
                  onClick={(e) => {
                    if (e.detail === 0) onMove?.(p, bead);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                      e.preventDefault();
                      onMove?.(
                        p,
                        bead,
                        (e.key === "ArrowDown") === (bead === 0),
                      );
                    }
                  }}
                >
                  <span />
                  {marked && <b aria-hidden>{guide.up ? "↑" : "↓"}</b>}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
