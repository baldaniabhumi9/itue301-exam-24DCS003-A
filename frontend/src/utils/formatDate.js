// "2026-12-08" (or a full ISO string) -> "08/12/2026"
export function formatDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
