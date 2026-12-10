"use client";

import { useState } from "react";
import { HomeworkPhotoViewer } from "@/components/homework/homework-photo-viewer";

export function TeacherHomeworkPhotos({ submissionId, studentName, hasFinal }: {
  submissionId: string;
  studentName: string;
  hasFinal: boolean;
}) {
  const [kind, setKind] = useState<"first" | "final">(hasFinal ? "final" : "first");
  return (
    <div className="tv7-review-photos">
      {hasFinal && (
        <div className="tv7-photo-switch" role="group" aria-label="Submission photos">
          <button type="button" aria-pressed={kind === "first"} onClick={() => setKind("first")}>First photo</button>
          <button type="button" aria-pressed={kind === "final"} onClick={() => setKind("final")}>Final photo</button>
        </div>
      )}
      <HomeworkPhotoViewer
        key={kind}
        submissionId={submissionId}
        studentName={studentName}
        kind={kind}
        label={kind === "first" ? "First photo" : "Final photo"}
        inspection
        preview
      />
    </div>
  );
}
