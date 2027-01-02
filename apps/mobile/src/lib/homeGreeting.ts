const LIMA_TZ = "America/Lima";

export function greetingForHour(hour: number): "días" | "tardes" | "noches" {
  if (hour >= 5 && hour < 12) {
    return "días";
  }
  if (hour >= 12 && hour < 19) {
    return "tardes";
  }
  return "noches";
}

export function greetingLine(firstName: string | undefined, now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: LIMA_TZ,
    }).format(now),
  );
  const part = greetingForHour(hour);
  const name = firstName?.trim();
  if (name === undefined || name === "") {
    return `Buenas ${part}`;
  }
  const short =
    name.split(/\s+/)[0]?.replace(/,$/, "") ??
    name;
  return `Buenas ${part}, ${short}`;
}