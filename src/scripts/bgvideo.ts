// Decorative background loops: no network until near the viewport, paused off-screen,
// and never loaded at all for reduced motion or Save-Data (the poster stays).
type Conn = { saveData?: boolean };
const still =
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  Boolean((navigator as Navigator & { connection?: Conn }).connection?.saveData);

const vids = document.querySelectorAll<HTMLVideoElement>('video[data-bgvideo]');
if (!still && vids.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) {
          if (!v.dataset.loaded) {
            v.dataset.loaded = '1';
            const name = v.dataset.bgvideo!;
            for (const [ext, type] of [['webm', 'video/webm'], ['mp4', 'video/mp4']]) {
              const s = document.createElement('source');
              s.src = `/video/${name}.${ext}`;
              s.type = type;
              v.append(s);
            }
            v.load();
            v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
          }
          v.play().catch(() => {});
        } else if (v.dataset.loaded) {
          v.pause();
        }
      }
    },
    { rootMargin: '300px 0px' },
  );
  vids.forEach((v) => io.observe(v));
}
