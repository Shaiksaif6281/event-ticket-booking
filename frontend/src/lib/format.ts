/** "₹1,499.50", "₹800", or "Free". Uses Indian digit grouping. */
export function formatPrice(amount: number): string {
  if (amount === 0) return "Free";
  const fractionDigits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

const dateParts = (iso: string) => {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString("en-IN", { day: "numeric" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }),
    weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
    time: d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }),
    year: d.getFullYear(),
  };
};

export { dateParts };

/** "Sat, 1 Feb 2030, 7:00 pm" in the viewer's time zone. */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export const pluralize = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
