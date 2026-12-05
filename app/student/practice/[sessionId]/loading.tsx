import "@/components/student/practice-assessment.css";

/** Focus-shell skeleton shown while a practice session loads. */
export default function PracticeSessionLoading() {
  return (
    <div className="atelier-theme assessment-loading" role="status" aria-busy="true">
      <div>
        <p>Opening your assessment…</p>
        {[0, 1, 2, 3].map(index => <div key={index} className="assessment-placeholder" aria-hidden="true" />)}
      </div>
    </div>
  );
}
