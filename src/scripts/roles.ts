// 02: one bar steps from role to role as you scroll; the role inside it opens and the big dates change with it.
// Wide screens: the list is pinned and scrolling, pointing, clicking or tabbing picks the role.
// Phones and tablets: every role stays open and the bar follows the one being read.
const list = document.querySelector<HTMLElement>('[data-roles]');
const room = list?.closest<HTMLElement>('.experience');
if (list && room) {
  const jobs = [...list.querySelectorAll<HTMLElement>('.job')];
  const part = (j: HTMLElement, s: string) => j.querySelector<HTMLElement>(s)!;
  const pinned = window.matchMedia('(min-width: 1000px) and (min-height: 660px)');
  const slot = (k: string) => list.querySelector<HTMLElement>(`[data-y="${k}"]`)!;
  let now = -1;
  room.style.setProperty('--steps', String(jobs.length));

  // digits that change roll in, the rest stay put
  const setYear = (el: HTMLElement, v: string) => {
    const prev = el.textContent ?? '';
    if (prev === v) return;
    el.innerHTML = [...v].map((c, n) => `<span class="dg${c === prev[n] ? '' : ' tick'}" style="--n:${n}">${c}</span>`).join('');
  };
  // where the bar ends up: closed roles are one row tall, so this is known before anything moves
  const place = () => {
    const job = jobs[now], px = (k: string, v: number) => list.style.setProperty(k, `${v}px`);
    if (pinned.matches) {
      const open = Math.max(...jobs.map((j) => part(j, '.more-in').offsetHeight)) + 28;
      const y = jobs.slice(0, now).reduce((sum, j) => sum + part(j, '.row').offsetHeight, 0);
      px('--open', open); px('--bar-y', y); px('--years-y', y); px('--bar-h', part(job, '.row').offsetHeight + open);
    } else {
      px('--bar-y', job.offsetTop); px('--bar-h', job.offsetHeight);
      px('--years-y', part(job, '.dates').getBoundingClientRect().top - list.getBoundingClientRect().top);
    }
  };
  const show = (i: number) => {
    if (i === now) return;
    now = i;
    jobs.forEach((j, n) => j.classList.toggle('is-now', n === i));
    const [m0, y0] = jobs[i].dataset.from!.split(' '), to = jobs[i].dataset.to!.trim().split(' ');
    slot('m0').textContent = m0; slot('m1').textContent = to.length > 1 ? to[0] : '';
    setYear(slot('y0'), y0); setYear(slot('y1'), to[to.length - 1]);
    place();
  };

  const track = () => room.offsetHeight - window.innerHeight;
  let tick = false;
  const draw = () => {
    tick = false;
    if (pinned.matches) {
      const p = Math.min(1, Math.max(0, -room.getBoundingClientRect().top / track()));
      return show(Math.min(jobs.length - 1, Math.floor(p * jobs.length)));
    }
    const pen = window.innerHeight * 0.55;
    show(Math.max(0, jobs.filter((j) => j.getBoundingClientRect().top <= pen).length - 1));
  };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(draw); } };
  window.addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(() => { if (now >= 0) place(); ask(); }).observe(document.body);
  document.fonts?.ready.then(place);

  // Picking a role moves the page to that role's stretch of scroll. The list is pinned, so nothing appears to jump,
  // and scrolling on from there carries on with the next role.
  const go = (i: number) => {
    if (!pinned.matches || i === now) return;
    const y = room.getBoundingClientRect().top + window.scrollY + ((i + 0.5) / jobs.length) * track();
    if (window.dispatchEvent(new CustomEvent('pk:jump', { detail: y, cancelable: true }))) window.scrollTo({ top: y, behavior: 'instant' });
    show(i);
  };
  // the pointer only counts when it really moved while the list is holding still, not when rows slide under it
  let wheel = 0, last = [0, 0];
  window.addEventListener('wheel', () => { wheel = performance.now(); }, { passive: true });
  jobs.forEach((j, i) => {
    j.addEventListener('click', () => go(i));
    j.addEventListener('focusin', () => go(i));
    j.addEventListener('pointermove', (e) => {
      const moved = Math.hypot(e.clientX - last[0], e.clientY - last[1]) > 2;
      last = [e.clientX, e.clientY];
      const top = room.getBoundingClientRect().top;
      if (moved && e.pointerType === 'mouse' && performance.now() - wheel > 300 && top <= 0 && -top <= track()) go(i);
    });
  });
  draw();
}
export {};
