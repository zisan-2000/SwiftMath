const prefix = "swiftmath:practice-draft:";
const retentionMs = 24 * 60 * 60 * 1000;

export function practiceDraftKey(
  instituteId: string,
  studentId: string,
  sessionId: string,
) {
  return prefix + JSON.stringify([instituteId, studentId, sessionId]);
}

export function validPracticeAnswer(value: unknown): value is string {
  return typeof value === "string" && /^-?\d{0,15}$/.test(value);
}

export function readPracticeDraft(
  storage: Storage,
  key: string,
  questionIds: string[],
  now = Date.now(),
) {
  for (const storedKey of Object.keys(storage)) {
    if (!storedKey.startsWith(prefix)) continue;
    try {
      const draft = JSON.parse(storage.getItem(storedKey) ?? "null");
      if (
        !Number.isFinite(draft?.updatedAt) ||
        now - draft.updatedAt > retentionMs
      )
        storage.removeItem(storedKey);
    } catch {
      storage.removeItem(storedKey);
    }
  }
  const draft = JSON.parse(storage.getItem(key) ?? "null");
  return Object.fromEntries(
    questionIds.flatMap((id) => {
      const answer = draft?.answers?.[id];
      return validPracticeAnswer(answer) ? [[id, answer]] : [];
    }),
  ) as Record<string, string>;
}

export function savePracticeDraft(
  storage: Storage,
  key: string,
  answers: Record<string, string>,
) {
  storage.setItem(key, JSON.stringify({ updatedAt: Date.now(), answers }));
}

export function clearPracticeDrafts(storage: Storage) {
  for (const key of Object.keys(storage)) {
    if (key.startsWith(prefix)) storage.removeItem(key);
  }
}
