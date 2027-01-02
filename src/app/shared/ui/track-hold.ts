import { ignoreNextClick } from './track-drag';

/** In milliseconds. Shorter than the menu that a browser opens after a long press. */
const HOLD = 350;
/** Pixels a finger can move before it counts as a swipe. */
const SLACK = 8;
/** Pixels from the top or the bottom where the page scrolls along, and by how much each time. */
const EDGE = 110;
const SCROLL_STEP = 7;
/** Pixels that the bars at the top and the bottom cover. */
const BARS = 76;
const FRAME = 16;

export interface HoldHandlers {
  readonly start: () => void;
  /** Keeps coming while it is held, because the page can scroll below a still finger. */
  readonly move: (x: number, y: number) => void;
  readonly drop: () => void;
  readonly cancel: () => void;
}

/**
 * Starts a drag once the pointer stays down for a moment, so that a swipe still scrolls. Escape
 * cancels. Aborting the result stops it.
 */
export function trackHold(down: PointerEvent, handlers: HoldHandlers): AbortController {
  const listeners = new AbortController();
  const { signal } = listeners;
  let pointer = { x: down.clientX, y: down.clientY };
  let frames: ReturnType<typeof setInterval> | undefined;

  const follow = () => {
    if (pointer.y < EDGE) window.scrollBy(0, -SCROLL_STEP);
    if (pointer.y > window.innerHeight - EDGE) window.scrollBy(0, SCROLL_STEP);
    // Over a bar counts as what is right beside it.
    handlers.move(pointer.x, Math.max(BARS, Math.min(window.innerHeight - BARS, pointer.y)));
  };
  const hold = setTimeout(() => {
    handlers.start();
    frames = setInterval(follow, FRAME);
  }, HOLD);
  signal.addEventListener('abort', () => {
    clearTimeout(hold);
    clearInterval(frames);
  });

  const end = (finish: () => void) => {
    const hasStarted = frames !== undefined;
    listeners.abort();
    if (hasStarted) finish();
  };
  document.addEventListener(
    'pointermove',
    (move) => {
      pointer = { x: move.clientX, y: move.clientY };
      const distance = Math.hypot(pointer.x - down.clientX, pointer.y - down.clientY);
      if (frames === undefined && distance > SLACK) listeners.abort();
    },
    { signal },
  );
  document.addEventListener(
    'pointerup',
    () =>
      end(() => {
        ignoreNextClick();
        handlers.drop();
      }),
    { signal },
  );
  document.addEventListener('pointercancel', () => end(handlers.cancel), { signal });
  document.addEventListener(
    'keydown',
    (key) => {
      if (key.key === 'Escape') end(handlers.cancel);
    },
    { signal, capture: true },
  );
  return listeners;
}
