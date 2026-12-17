const peruTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Lima",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function isServiceOpen(date: Date): boolean {
  const parts = peruTime.formatToParts(date);
  const weekday = parts.find(part => part.type === "weekday")?.value;
  const hour = Number(parts.find(part => part.type === "hour")?.value);
  const minute = Number(parts.find(part => part.type === "minute")?.value);
  const minutes = hour * 60 + minute;

  return weekday !== "Sun" && minutes >= 450 && minutes < 1140;
}
