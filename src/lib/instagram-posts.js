// The desktop grid and the phone carousel share the same links. Native scrolling
// handles touch gestures and scroll snapping, including when the viewport changes.
export function setupInstagramPosts(document) {
  const strip = document.getElementById('insta-posts');
  const nav = document.querySelector('#instagram .post-nav');
  if (!strip || !nav || strip.hasAttribute('data-carousel')) return;
  const posts = [...strip.querySelectorAll('a')];
  const [previous, next] = nav.querySelectorAll('button');
  const status = nav.querySelector('.post-position');
  const view = document.defaultView;
  const last = posts.length - 1;
  if (last < 1 || !previous || !next || !status || !view) return;

  // Each post fills the viewport, with the same gap between consecutive posts.
  const range = () => strip.scrollWidth - strip.clientWidth;
  const clamp = index => Math.max(0, Math.min(last, index));
  const current = () => range() > 1 ? clamp(Math.round(last * strip.scrollLeft / range())) : 0;

  function sync() {
    const index = current();
    previous.disabled = index === 0;
    next.disabled = index === last;
    const text = `${index + 1} of ${posts.length}`;
    if (status.textContent !== text) status.textContent = text;
  }

  function move(index) {
    const reduced = view.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({ left: clamp(index) * range() / last, behavior: reduced ? 'auto' : 'smooth' });
  }

  previous.addEventListener('click', () => move(current() - 1));
  next.addEventListener('click', () => move(current() + 1));
  strip.addEventListener('keydown', event => {
    const index = posts.indexOf(event.target);
    if (index < 0 || range() <= 1 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destinations = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const target = clamp(destinations[event.key]);
    posts[target].focus({ preventScroll: true });
    move(target);
  });
  strip.addEventListener('scroll', sync, { passive: true });
  view.addEventListener('resize', sync);
  strip.dataset.carousel = '';
  nav.hidden = false;
  sync();
}
