/** A random ID that no other device will make, so trips can sync later without clashing. */
export function newId(): string {
  return crypto.randomUUID();
}
