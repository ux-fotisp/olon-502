const THEME_STORAGE_KEY = 'cms502-theme';

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
};

let desiredTheme: 'light' | 'dark' | null = null;
let activeTransition: ViewTransitionLike | null = null;
let transitionSeq = 0;
let captureBound = false;

function ensureActiveTransitionCapture(): void {
  if (captureBound || typeof window === 'undefined') return;
  captureBound = true;
  window.addEventListener(
    'click',
    (e: MouseEvent) => {
      if (!activeTransition) return;
      if (e.target instanceof Element && e.target.closest('[data-theme-toggle]')) return;
      if (e.clientX === 0 && e.clientY === 0) return;

      const toggles = document.querySelectorAll<HTMLElement>('[data-theme-toggle]');
      for (const btn of toggles) {
        const rect = btn.getBoundingClientRect();
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          e.preventDefault();
          e.stopPropagation();
          toggleOlonTheme(e);
          return;
        }
      }
    },
    true,
  );
}

export function syncThemeButtons(theme?: string): void {
  ensureActiveTransitionCapture();
  const activeTheme = theme ?? document.documentElement.getAttribute('data-theme') ?? 'light';
  const isDark = activeTheme === 'dark';
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((el) => {
    el.setAttribute('aria-pressed', String(isDark));
  });
  document.querySelectorAll<HTMLElement>('[data-set-theme]').forEach((el) => {
    const target = el.getAttribute('data-set-theme') === 'dark' ? 'dark' : 'light';
    const active = target === activeTheme;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-pressed', String(active));
  });
}

export function setOlonTheme(target: 'light' | 'dark', event?: MouseEvent): void {
  const root = document.documentElement;
  const current = desiredTheme ?? (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  if (current === target) {
    syncThemeButtons(target);
    return;
  }
  toggleOlonTheme(event);
}

export function toggleOlonTheme(event?: MouseEvent): void {
  ensureActiveTransitionCapture();
  const root = document.documentElement;
  const current =
    desiredTheme ?? (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  const next: 'light' | 'dark' = current === 'dark' ? 'light' : 'dark';
  desiredTheme = next;

  const commit = (theme: 'light' | 'dark') => {
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage restrictions
    }
    syncThemeButtons(theme);
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => ViewTransitionLike;
  };

  // If a View Transition is already in flight, cancel it and commit synchronously
  if (activeTransition || !docWithVT.startViewTransition || reduceMotion || !event) {
    transitionSeq++;
    activeTransition?.skipTransition?.();
    activeTransition = null;
    root.classList.remove('is-theme-transitioning');
    commit(next);
    desiredTheme = null;
    return;
  }

  let x = event.clientX;
  let y = event.clientY;
  if (x === 0 && y === 0 && event.currentTarget instanceof HTMLElement) {
    const rect = event.currentTarget.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const seq = ++transitionSeq;
  root.classList.add('is-theme-transitioning');
  const transition = docWithVT.startViewTransition(() => {
    if (transitionSeq !== seq) return;
    const applied = desiredTheme ?? next;
    desiredTheme = null;
    commit(applied);
  });
  activeTransition = transition;

  transition.ready
    .then(() => {
      if (activeTransition !== transition || transitionSeq !== seq) return;
      const maxRadius = Math.hypot(window.innerWidth, window.innerHeight);
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    .catch(() => {
      if (transitionSeq === seq) {
        desiredTheme = null;
      }
    });

  transition.finished.finally(() => {
    if (transitionSeq === seq) {
      activeTransition = null;
      desiredTheme = null;
      root.classList.remove('is-theme-transitioning');
    }
  });
}
