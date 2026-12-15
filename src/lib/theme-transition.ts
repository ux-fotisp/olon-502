const THEME_STORAGE_KEY = 'cms502-theme';

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
};

let pendingTheme: 'light' | 'dark' | null = null;
let activeTransition: ViewTransitionLike | null = null;

export function syncThemeButtons(theme?: string): void {
  const activeTheme = theme ?? document.documentElement.getAttribute('data-theme') ?? 'light';
  const isDark = activeTheme === 'dark';
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((el) => {
    el.setAttribute('aria-pressed', String(isDark));
  });
}

export function toggleOlonTheme(event?: MouseEvent): void {
  const root = document.documentElement;
  const current =
    pendingTheme ?? (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  const next: 'light' | 'dark' = current === 'dark' ? 'light' : 'dark';
  pendingTheme = next;

  const apply = () => {
    pendingTheme = null;
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage restrictions
    }
    syncThemeButtons(next);
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => ViewTransitionLike;
  };

  // If a View Transition is already in flight, cancel it and apply synchronously
  if (activeTransition || !docWithVT.startViewTransition || reduceMotion || !event) {
    activeTransition?.skipTransition?.();
    activeTransition = null;
    root.classList.remove('is-theme-transitioning');
    apply();
    return;
  }

  let x = event.clientX;
  let y = event.clientY;
  if (x === 0 && y === 0 && event.currentTarget instanceof HTMLElement) {
    const rect = event.currentTarget.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  root.classList.add('is-theme-transitioning');
  const transition = docWithVT.startViewTransition(apply);
  activeTransition = transition;

  transition.ready
    .then(() => {
      if (activeTransition !== transition) return;
      const maxRadius = Math.hypot(window.innerWidth, window.innerHeight);
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: 800,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    .catch(() => {
      if (activeTransition === transition) {
        pendingTheme = null;
      }
    });

  transition.finished.finally(() => {
    if (activeTransition === transition) {
      activeTransition = null;
      pendingTheme = null;
      root.classList.remove('is-theme-transitioning');
    }
  });
}
