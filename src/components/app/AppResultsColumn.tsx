"use client";

type AppResultsColumnProps = {
  placeholder?: boolean;
};

/** Results column: placeholder in 7.1, filled in 7.2. */
export function AppResultsColumn({ placeholder = false }: AppResultsColumnProps) {
  if (placeholder) {
    return (
      <aside className="ap-results ap-results--placeholder" aria-hidden>
        <p className="ap-results-placeholder">Monthly cost and model ranking</p>
      </aside>
    );
  }
  return null;
}