// Body text + media wrap (see .s26-text-media in section-bands.css).
// From 900px the image floats right; a list item that would start within ~200px of the
// image bottom clears it, so no item is squeezed beside just the last sliver of the image.
const MIN_WIDTH = window.matchMedia('(min-width: 900px)');
const CLEAR_ZONE = 200;

function layout() {
  document.querySelectorAll<HTMLElement>('.s26-text-media').forEach((box) => {
    const media = box.querySelector<HTMLElement>(':scope > .s26-text-media__media');
    const items = Array.from(box.querySelectorAll<HTMLElement>(':scope > ul > li, :scope > ol > li'));
    items.forEach((item) => item.classList.remove('s26-text-media__clear'));
    if (!media || !MIN_WIDTH.matches) return;
    const bottom = media.getBoundingClientRect().bottom;
    for (const item of items) {
      const top = item.getBoundingClientRect().top;
      if (top >= bottom) break;
      if (top > bottom - CLEAR_ZONE) {
        item.classList.add('s26-text-media__clear');
        break;
      }
    }
  });
}

let frame = 0;
function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(layout);
}

if (document.querySelector('.s26-text-media')) {
  schedule();
  window.addEventListener('load', schedule);
  window.addEventListener('resize', schedule);
  MIN_WIDTH.addEventListener('change', schedule);
  document.fonts?.ready.then(schedule);
}
