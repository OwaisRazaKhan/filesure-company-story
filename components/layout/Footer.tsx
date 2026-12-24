export function Footer({ note, records }: { note: string | null; records: number }) {
  return (
    <footer className="border-t border-line">
      <div className="wrap grid gap-8 py-12 text-[15px] text-muted md:grid-cols-3 md:gap-10">
        <div><h2 className="mb-1 font-medium text-ink">Source</h2><p>One file with {records} filing records. {note}</p></div>
        <div><h2 className="mb-1 font-medium text-ink">Growth</h2><p>(This year − previous year) ÷ previous year × 100. When a year is missing, the last year with accounts is used and the span is stated.</p></div>
        <div><h2 className="mb-1 font-medium text-ink">Profit margin</h2><p>Profit ÷ revenue × 100. FY24 means the financial year from April 2023 to March 2024.</p></div>
      </div>
    </footer>
  );
}
