import { ref, type Ref } from 'vue';

/** The share of the remaining way that is covered in one frame at 60 frames per second. */
const EASE_PER_FRAME = 0.09;
const FRAME_MILLISECONDS = 16.67;
/** Above this the rest of the way is too small to see, the animation ends. */
const DONE_PROGRESS = 0.995;

export interface AnimationProgress {
  /** 0 when the animation starts, 1 once it has come to rest and before it has ever started. */
  progress: Ref<number>;
  start: () => void;
}

/**
 * A progress that eases out from 0 to 1: fast at first, slower towards the end, at the same
 * speed on every frame rate. With reduced motion it stays at 1.
 */
export function useProgress(): AnimationProgress {
  const hasReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress = ref(1);
  let lastTime = 0;
  let isRunning = false;

  function advance(time: number): void {
    const frames = (time - lastTime) / FRAME_MILLISECONDS;
    lastTime = time;
    progress.value += (1 - progress.value) * (1 - (1 - EASE_PER_FRAME) ** frames);
    if (progress.value > DONE_PROGRESS) {
      progress.value = 1;
      isRunning = false;
      return;
    }
    requestAnimationFrame(advance);
  }

  function start(): void {
    if (hasReducedMotion) {
      return;
    }
    progress.value = 0;
    lastTime = performance.now();
    if (isRunning) {
      return;
    }
    isRunning = true;
    requestAnimationFrame(advance);
  }

  return { progress, start };
}
