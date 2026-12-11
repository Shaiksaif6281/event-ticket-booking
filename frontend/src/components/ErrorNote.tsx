export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-rose-pale px-3 py-2 text-sm text-rose">
      {message}
    </p>
  );
}

export const errorMessage = (e: unknown, fallback = "Something went wrong. Try again.") =>
  e instanceof Error && e.message ? e.message : fallback;
