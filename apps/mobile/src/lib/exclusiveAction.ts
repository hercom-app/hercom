/** El segundo toque llega antes del re-render. El ref corta esa carrera. */
export function tryBeginExclusive(lock: { current: boolean }): boolean {
  if (lock.current) {
    return false;
  }
  lock.current = true;
  return true;
}

export function endExclusive(lock: { current: boolean }): void {
  lock.current = false;
}
