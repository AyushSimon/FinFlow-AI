let counter = 0;

/**
 * Generates collision-resistant IDs offline without relying on Node crypto.
 */
export function generateId(prefix = 'id'): string {
  counter = (counter + 1) % 0xffff;
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  const seq = counter.toString(36).padStart(3, '0');
  return `${prefix}_${ts}_${seq}${rand}`;
}

/**
 * Deterministic lightweight hash for duplicate detection in CSV/statement imports.
 */
export function simpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
