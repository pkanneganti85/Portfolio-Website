// Decorative background loops: no network until near the viewport, paused off-screen,
// and never loaded at all for reduced motion or Save-Data (the poster stays).
type Conn = { saveData?: boolean };
const still =
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  Boolean((navigator as Navigator & { connection?: Conn }).connection?.saveData);

const vids = document.querySelectorAll<HTMLVideoElement>('video[data-bgvideo]');
if (!still && vids.length && 'IntersectionObserver' in window) {
  // fetched well before it is on screen, so starting it never lands in the middle of the scroll towards it
  const load = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const v = e.target as HTMLVideoElement;
      load.unobserve(v);
      for (const [ext, type] of [['webm', 'video/webm'], ['mp4', 'video/mp4']]) {
        const s = document.createElement('source');
        s.src = `/video/${v.dataset.bgvideo}.${ext}`;
        s.type = type;
        v.append(s);
      }
      v.preload = 'auto';
      v.load();
      play.observe(v);
    }
  }, { rootMargin: '150% 0px' });
  const play = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
    }
  }, { rootMargin: '300px 0px' });
  vids.forEach((v) => load.observe(v));
}
