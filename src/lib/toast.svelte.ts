/** One message at a time, with an optional way back. */
interface Toast {
  id: number;
  msg: string;
  action?: { label: string; run: () => void };
}

/** Long enough to read a line; longer when there is something to click. */
const READ_MS = 2800;
const ACT_MS = 7000;

export const toasts = $state<{ current: Toast | null }>({ current: null });
let timer: ReturnType<typeof setTimeout> | null = null;
let nextId = 0;

export function showToast(msg: string, options: { ms?: number; action?: Toast['action'] } = {}): void {
  if (timer !== null) clearTimeout(timer);
  toasts.current = { id: ++nextId, msg, action: options.action };
  timer = setTimeout(dismissToast, options.ms ?? (options.action ? ACT_MS : READ_MS));
}

export function dismissToast(): void {
  toasts.current = null;
}
