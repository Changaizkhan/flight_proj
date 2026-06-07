/** Format typing as HH:MM — after 2 hour digits, inserts ":" (e.g. 12 → 12:, 1230 → 12:30). */
export function formatHmTimeInput(next, prev = "") {
  const digits = String(next ?? "")
    .replace(/\D/g, "")
    .slice(0, 4);
  if (!digits) return "";

  if (digits.length < 2) return digits;

  if (digits.length === 2) {
    const prevDigits = String(prev).replace(/\D/g, "");
    const deletingColon =
      prevDigits.length >= 2 && String(next).replace(/\D/g, "").length === 2 && !String(next).includes(":");
    if (deletingColon) return digits;
    return `${digits}:`;
  }

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}
