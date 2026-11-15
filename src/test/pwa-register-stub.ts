// Test-only stand-in for vite-plugin-pwa's virtual module (the real one exists only in app builds).
export function registerSW() {
  return () => Promise.resolve();
}
