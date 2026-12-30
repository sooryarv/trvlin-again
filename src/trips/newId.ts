/** A random ID that works offline and that no other device will make. */
export function newId(): string {
  return crypto.randomUUID();
}
