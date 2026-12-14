export const DEFAULT_ROTATION_INTERVAL = 5000;

interface AutoRotatingTabsOptions<TabElement extends Element = Element> {
  root: Element;
  tabs: TabElement[];
  activate: (tab: TabElement) => void;
  interval?: number;
  onIntervalStart?: () => void;
  onIntervalPause?: () => void;
}

const ACTIVATION_KEYS = new Set([
  'Enter',
  ' ',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
]);

export function setupAutoRotatingTabs<TabElement extends Element>({
  root,
  tabs,
  activate,
  interval = DEFAULT_ROTATION_INTERVAL,
  onIntervalStart,
  onIntervalPause,
}: AutoRotatingTabsOptions<TabElement>) {
  if (tabs.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let timer = 0;
  let stopped = false;
  let hidden = false;

  const selectedTabIndex = () => {
    const selectedIndex = tabs.findIndex((tab) => (
      tab.getAttribute('aria-selected') === 'true'
      || tab.getAttribute('aria-expanded') === 'true'
      || tab.classList.contains('is-active')
    ));

    return selectedIndex >= 0 ? selectedIndex : 0;
  };

  const clearTimer = () => {
    if (!timer) return;
    window.clearTimeout(timer);
    timer = 0;
  };

  const schedule = () => {
    clearTimer();
    if (stopped || hidden || !root.isConnected) return;

    onIntervalStart?.();
    timer = window.setTimeout(() => {
      if (document.visibilityState === 'hidden') {
        schedule();
        return;
      }

      const nextIndex = (selectedTabIndex() + 1) % tabs.length;
      activate(tabs[nextIndex]);
      schedule();
    }, interval);
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimer();
    onIntervalPause?.();
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', stop);
    tab.addEventListener('keydown', (event) => {
      if (!(event instanceof KeyboardEvent) || !ACTIVATION_KEYS.has(event.key)) return;
      stop();
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hidden = true;
      clearTimer();
      onIntervalPause?.();
      return;
    }

    hidden = false;
    if (!stopped) schedule();
  });

  schedule();
}
