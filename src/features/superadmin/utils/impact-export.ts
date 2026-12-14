export type ImpactReport = "summary" | "ranking" | "activity";
export type ImpactPeriod = { from: string; to: string };

export function validImpactPeriod(period: ImpactPeriod) {
  const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
  return valid(period.from) && valid(period.to) && period.from <= period.to
    && (Date.parse(period.to) - Date.parse(period.from)) / 86400000 < 366;
}

export function defaultImpactPeriod(now = new Date()): ImpactPeriod {
  const to = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Lima" }).format(now);
  return { from: new Date(Date.parse(to) - 29 * 86400000).toISOString().slice(0, 10), to };
}

export function toCsv(rows: (string | number | null)[][]) {
  const cell = (value: string | number | null) => {
    let text = value === null ? "" : String(value);
    // Neutralize spreadsheet formulas while keeping numeric values numeric.
    if (typeof value === "string" && /^[\s\uFEFF]*[=+@-]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + rows.map(row => row.map(cell).join(";")).join("\r\n") + "\r\n";
}
