"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveSetAction } from "@/app/flash-anzan/actions";
import {
  calculateFlashAnswer,
  parseFlashSequence,
  validateFlashSet,
  type FlashSetInput,
  type FlashTiming,
} from "@/lib/flash-anzan";
import { FlashPresentation } from "@/components/flash-anzan/flash-presentation";
import { SessionSoundSettings } from "./flash-sound-settings";
import { resolveMix, soundPreset, type SoundSession, type SoundPolicy } from "@/lib/flash-sound";

type Row = {
  key: number;
  text: string;
  numberIntervalMs?: number;
  answerDurationMs?: number;
  questionGapMs?: number;
};
export function FlashStudio({
  initial,
  policy,
  initialSound,
  id,
  revision,
  base,
}: {
  initial?: FlashSetInput;
  policy: SoundPolicy;
  initialSound?: SoundSession | null;
  id?: string;
  revision?: number;
  base: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [timing, setTiming] = useState<FlashTiming>(
    initial ?? {
      numberIntervalMs: 1600,
      answerDurationMs: 10000,
      questionGapMs: 5000,
    },
  );
  const [mode, setMode] = useState<"EACH" | "END">(
    initial?.answerMode ?? "END",
  );
  const [sound, setSound] = useState(() => initialSound === undefined ? soundPreset(policy) : initialSound);
  const [rows, setRows] = useState<Row[]>(
    () =>
      initial?.questions.map((q, i) => ({
        ...q,
        key: i,
        text: q.terms.map((n) => (n >= 0 ? `+${n}` : `${n}`)).join(" "),
      })) ?? [{ key: 0, text: "+4 -2 +7 -1" }],
  );
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [preview, setPreview] = useState<FlashSetInput | null>(null);
  const [currentRevision, setRevision] = useState(revision);
  const [dirty, setDirty] = useState(false);
  const saveLock = useRef(false),
    savedId = useRef(id);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function config() {
    return validateFlashSet({
      ...timing,
      name,
      answerMode: mode,
      soundEnabled: sound ? true : initial?.soundEnabled ?? true,
      questions: rows.map(({ text, ...q }) => ({
        ...q,
        terms: parseFlashSequence(text),
      })),
    });
  }
  function updateRow(index: number, change: Partial<Row>) {
    setRows(rows.map((r, i) => (i === index ? { ...r, ...change } : r)));
    setDirty(true);
  }
  function move(index: number, direction: number) {
    const copy = [...rows];
    [copy[index], copy[index + direction]] = [
      copy[index + direction],
      copy[index],
    ];
    setRows(copy);
    setDirty(true);
  }
  function save(publish: boolean) {
    if (saveLock.current) return;
    setError("");
    setMessage("");
    try {
      const input = { ...config(), ...(sound && { soundSettings: sound }) };
      saveLock.current = true;
      startTransition(async () => {
        try {
          const result = await saveSetAction(input, {
            id: savedId.current,
            revision: currentRevision,
            publish,
          });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setDirty(false);
          savedId.current = result.value.id;
          setRevision(result.value.revision);
          setMessage(
            publish
              ? "Published. Existing assignments retain their original questions and timing."
              : "Draft saved.",
          );
          if (!id) router.replace(`${base}/sets/${result.value.id}`);
          router.refresh();
        } catch {
          setError(
            "Connection lost while saving. Reload to check the saved version before retrying; your edits are still here.",
          );
        } finally {
          saveLock.current = false;
        }
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check your questions.");
    }
  }
  if (preview)
    return <FlashPresentation set={preview} mix={resolveMix(policy, sound, preview.soundEnabled)} onExit={() => setPreview(null)} />;
  return (
    <fieldset disabled={pending} className="min-w-0 border-0 p-0">
      <div className="flash-studio space-y-6" onChange={() => setDirty(true)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={base}
            onClick={(e) => {
              if (dirty && !confirm("Leave without saving these edits?"))
                e.preventDefault();
            }}
            className="text-sm underline"
          >
            ← Flash Anzan workspace
          </Link>
          <span className="text-sm text-muted-foreground">
            {dirty ? "Unsaved changes" : "All changes saved"}
          </span>
        </div>
        <section className="flash-panel space-y-5">
          <div>
            <p className="flash-eyebrow">Question studio</p>
            <h2 className="text-xl font-semibold">
              Build a focused flash session
            </h2>
          </div>
          <label className="flash-field">
            Set name
            <input
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Daily Flash Practice"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["numberIntervalMs", "Number interval", 0.2, 10],
                ["answerDurationMs", "Answer writing time", 1, 120],
                ["questionGapMs", "Question gap", 0, 30],
              ] as const
            ).map(([key, label, min, max]) => (
              <label className="flash-field" key={key}>
                {label} (seconds)
                <input
                  type="number"
                  min={min}
                  max={max}
                  step="0.001"
                  value={timing[key] / 1000}
                  onChange={(e) =>
                    setTiming({
                      ...timing,
                      [key]: Math.round(Number(e.target.value) * 1000),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Number display → answer writing → question gap. Each duration is
            independent.
          </p>
          <div className="flex flex-wrap gap-5">
            <label className="flash-field">
              Reveal answers
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as "EACH" | "END")}
              >
                <option value="END">All answers at the end</option>
                <option value="EACH">After each locked answer</option>
              </select>
            </label>
          </div>
          <SessionSoundSettings policy={policy} session={sound} change={settings => {
            setSound(settings);
            setDirty(true);
          }} />
        </section>
        <section className="space-y-3" aria-label="Questions">
          {rows.map((row, index) => {
            let answer = "—";
            try {
              answer = String(
                calculateFlashAnswer(parseFlashSequence(row.text)),
              );
            } catch {
              /* inline validation below on save */
            }
            return (
              <article key={row.key} className="flash-panel space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold">Question {index + 1}</h3>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      aria-label={`Move question ${index + 1} up`}
                    >
                      ↑
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={index === rows.length - 1}
                      onClick={() => move(index, 1)}
                      aria-label={`Move question ${index + 1} down`}
                    >
                      ↓
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRows([
                          ...rows,
                          {
                            ...row,
                            key: Math.max(...rows.map((r) => r.key)) + 1,
                          },
                        ]);
                        setDirty(true);
                      }}
                    >
                      Duplicate
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={rows.length === 1}
                      onClick={() => {
                        setRows(rows.filter((_, i) => i !== index));
                        setDirty(true);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
                <label className="flash-field">
                  Number sequence
                  <input
                    value={row.text}
                    onChange={(e) => updateRow(index, { text: e.target.value })}
                    placeholder="+4 -2 +7 -1"
                  />
                </label>
                <p className="text-sm">
                  Calculated answer: <strong>{answer}</strong>
                </p>
                <details>
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    Override timing for this question
                  </summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {(
                      [
                        ["numberIntervalMs", "Number interval"],
                        ["answerDurationMs", "Answer time"],
                        ["questionGapMs", "Gap"],
                      ] as const
                    ).map(([key, label]) => (
                      <label className="flash-field" key={key}>
                        {label} (seconds)
                        <input
                          type="number"
                          step="0.001"
                          value={row[key] == null ? "" : row[key]! / 1000}
                          placeholder={`Default: ${timing[key] / 1000}`}
                          onChange={(e) =>
                            updateRow(index, {
                              [key]:
                                e.target.value === ""
                                  ? undefined
                                  : Math.round(Number(e.target.value) * 1000),
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </details>
              </article>
            );
          })}
        </section>
        <Button
          variant="outline"
          disabled={rows.length >= 50}
          onClick={() => {
            setRows([
              ...rows,
              { key: Math.max(...rows.map((r) => r.key)) + 1, text: "" },
            ]);
            setDirty(true);
          }}
        >
          + Add question
        </Button>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-emerald-600 dark:text-emerald-400">
            {message}
          </p>
        )}
        <div className="flash-studio-actions sticky bottom-3 flex flex-wrap gap-3 rounded-2xl border bg-background/95 p-4 shadow-lg">
          <Button
            disabled={pending}
            onClick={() => save(false)}
            variant="outline"
          >
            {pending ? "Saving…" : "Save draft"}
          </Button>
          <Button disabled={pending} onClick={() => save(true)}>
            Publish set
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              try {
                setPreview(config());
              } catch (e) {
                setError(e instanceof Error ? e.message : "Check input.");
              }
            }}
          >
            Preview timing & playback
          </Button>
        </div>
      </div>
    </fieldset>
  );
}
