export const DOCUMENT_PICKER_SETTLE_MS = 400;
export const DOCUMENT_PICKER_MAX_WAIT_MS = 2500;

/**
 * Tras el selector de archivos, Android a veces no vuelve a "active".
 * Sin tope, la pantalla se queda cargando para siempre.
 */
export async function waitForAppActive(options: {
  currentState: string;
  subscribe: (onChange: (state: string) => void) => () => void;
  delay: (ms: number) => Promise<void>;
  settleMs?: number;
  maxWaitMs?: number;
}): Promise<void> {
  const settleMs = options.settleMs ?? DOCUMENT_PICKER_SETTLE_MS;
  const maxWaitMs = options.maxWaitMs ?? DOCUMENT_PICKER_MAX_WAIT_MS;

  if (options.currentState === "active") {
    await options.delay(settleMs);
    return;
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) {
        return;
      }
      settled = true;
      unsubscribe();
      clearTimeout(timer);
      void options.delay(settleMs).then(resolve);
    };
    const unsubscribe = options.subscribe((state) => {
      if (state === "active") {
        finish();
      }
    });
    const timer = setTimeout(finish, maxWaitMs);
  });
}
