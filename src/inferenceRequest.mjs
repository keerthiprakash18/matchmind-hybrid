/** Bound UI waiting even when a native model operation ignores cancellation.
 * The SDK still receives the signal separately; this cannot recall uploaded notes.
 */
export const ANALYSIS_TIMEOUT_MS = 180_000;

export function waitForInference(operation, signal) {
  return new Promise((resolve, reject) => {
    const aborted = () => reject(signal.reason ?? new DOMException('Analysis stopped', 'AbortError'));
    if (signal.aborted) {
      // Always observe an already-started operation, including its late rejection.
      Promise.resolve(operation).catch(() => {});
      aborted();
      return;
    }
    signal.addEventListener('abort', aborted, { once: true });
    Promise.resolve(operation).then(resolve, reject).finally(() => {
      signal.removeEventListener('abort', aborted);
    });
  });
}
