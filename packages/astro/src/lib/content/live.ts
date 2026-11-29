export function isLiveEntryNotFound(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "LiveEntryNotFoundError"
  );
}
