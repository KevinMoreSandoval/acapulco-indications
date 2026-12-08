const VISITOR_KEY = "acapulco.visitorId";
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let memoryVisitorId: string | undefined;

export function getVisitorId(): string {
  try {
    const stored = window.localStorage.getItem(VISITOR_KEY);
    if (stored && UUID_PATTERN.test(stored)) {
      memoryVisitorId = stored;
      return stored;
    }
    const id = memoryVisitorId ?? crypto.randomUUID();
    memoryVisitorId = id;
    window.localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    // When storage is blocked, retain one identity for this tab's lifetime.
    memoryVisitorId ??= crypto.randomUUID();
    return memoryVisitorId;
  }
}
