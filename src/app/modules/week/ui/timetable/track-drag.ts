import { DragKind } from '../../domain/drag';

/** Pixels the pointer moves before a press becomes a drag. */
const DRAG_DISTANCE = 4;

export interface DragHandlers {
  readonly move: (pointer: PointerEvent) => void;
  readonly drop: () => void;
  readonly cancel: () => void;
}

/**
 * Follows the pointer from a press until it is released. A short press stays a click, and Escape
 * cancels. Aborting the result stops listening.
 */
export function trackDrag(down: PointerEvent, handlers: DragHandlers): AbortController {
  const listeners = new AbortController();
  const { signal } = listeners;
  let hasMoved = false;
  let isCancelled = false;
  const cancel = () => {
    isCancelled = true;
    handlers.cancel();
  };
  document.addEventListener(
    'pointermove',
    (move) => {
      const distance = Math.hypot(move.clientX - down.clientX, move.clientY - down.clientY);
      hasMoved ||= distance >= DRAG_DISTANCE;
      if (hasMoved && !isCancelled) handlers.move(move);
    },
    { signal },
  );
  document.addEventListener(
    'pointerup',
    () => {
      listeners.abort();
      if (hasMoved) ignoreNextClick();
      if (hasMoved && !isCancelled) handlers.drop();
    },
    { signal },
  );
  document.addEventListener(
    'pointercancel',
    () => {
      listeners.abort();
      cancel();
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (key) => {
      if (key.key !== 'Escape' || !hasMoved || isCancelled) return;
      key.stopPropagation();
      cancel();
    },
    { signal, capture: true },
  );
  return listeners;
}

export function grabbedPart(pointer: PointerEvent): DragKind {
  return (pointer.target as Element).closest('.edge') ? 'resize' : 'move';
}

/** The browser sends a click right after a drag. The window hears it before the document does. */
function ignoreNextClick(): void {
  const listener = new AbortController();
  window.addEventListener('click', (click) => click.stopPropagation(), {
    capture: true,
    signal: listener.signal,
  });
  setTimeout(() => listener.abort());
}
