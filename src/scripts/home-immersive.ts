export function mountHomeImmersive(home: HTMLElement, signal: AbortSignal) {
  const stage = home.querySelector<HTMLElement>('.stage')!;
  const canvas = stage.querySelector('canvas')!;
  const poster = stage.querySelector('img')!;
  const resetButton = stage.querySelector<HTMLButtonElement>('[data-reset]')!;
  const toggle = stage.querySelector<HTMLButtonElement>('[data-motion]')!;
  const buttons = [...home.querySelectorAll<HTMLButtonElement>('[data-screen]')];
  const current = home.querySelector<HTMLAnchorElement>('.current a')!;
  const count = home.querySelector<HTMLElement>('[data-count]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  let visible = false;
  let worker: Worker | undefined;
  let ready = false,
    live = false,
    busy = false,
    pending = false;
  let width = 0,
    height = 0;
  let frame = 0,
    last = 0,
    time = 0.3;
  let sentAt = 0,
    renderTarget = 0,
    slowFrames = 0;
  let selected = 0,
    displayed = 0,
    change = 1;
  let yaw = 0,
    pitch = 0,
    drift = 0,
    target = 0,
    depth = 0;
  let drag: { id: number; x: number; y: number; yaw: number; pitch: number } | undefined;

  function draw() {
    if (!worker || !ready || !width) return;
    // A slow GPU should draw the latest input, never a backlog of old frames.
    if (busy) {
      pending = true;
      return;
    }
    busy = true;
    sentAt = performance.now();
    renderTarget = selected;
    pending = false;
    if (change === 1) displayed = selected;
    const eased = change * change * (3 - 2 * change);
    const scale = slowFrames >= 4 && !paused ? 0.75 : 1;
    worker.postMessage({
      width: Math.round(width * scale),
      height: Math.round(height * scale),
      time,
      from: displayed,
      to: selected,
      progress: eased,
      yaw: yaw + drift,
      tilt: pitch,
      depth,
    });
  }

  function tick(now: number) {
    const elapsed = Math.max(0, (now - last) / 1000);
    const delta = Math.min(0.06, elapsed);
    last = now;
    time += delta;
    drift += (target - drift) * (1 - Math.exp(-5 * delta));
    change = Math.min(1, change + elapsed / 0.76);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (!ready || document.hidden || !visible) return;
    draw();
    if (!paused && !drag) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function setPaused(value: boolean) {
    paused = value;
    toggle.textContent = paused ? '▶   Play' : 'Ⅱ   Pause';
    toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    if (reduced.matches && paused) {
      change = 1;
      drift = target = depth = 0;
    }
    sync();
  }

  function showPoster() {
    const button = buttons[selected];
    poster.removeAttribute('srcset');
    poster.src = button.dataset.poster!;
    poster.alt =
      button.dataset.project + ' on ' + button.textContent + ' surrounded by metallic green and silver loops';
    poster.hidden = false;
    canvas.hidden = !live;
    if (!live) delete stage.dataset.live;
  }

  function reset() {
    resetButton.hidden = true;
    change = 1;
    yaw = pitch = target = drift = 0;
    time = 0.3;
  }

  resetButton.addEventListener(
    'click',
    () => {
      reset();
      draw();
      canvas.focus({ preventScroll: true });
    },
    { signal },
  );

  buttons.forEach((button, index) =>
    button.addEventListener(
      'click',
      () => {
        if (change >= 0.5) displayed = selected;
        if (displayed !== index && live && !paused && !reduced.matches && !drag) {
          resetButton.hidden = true;
          change = 0;
          yaw = pitch = target = drift = 0;
        } else {
          reset();
        }
        selected = index;
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)));
        count.textContent = String(index + 1).padStart(2, '0');
        current.textContent = button.dataset.project!;
        current.href = button.dataset.href!;
        if (!live || paused || reduced.matches) showPoster();
        sync();
      },
      { signal },
    ),
  );

  toggle.addEventListener(
    'click',
    () => {
      if (!paused && change < 1) change = 1;
      setPaused(!paused);
    },
    { signal },
  );
  reduced.addEventListener('change', () => setPaused(reduced.matches), { signal });
  setPaused(paused);

  const clamp = (v: number) => Math.max(-0.55, Math.min(0.55, v));
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      change = 1;
      yaw += drift;
      drift = target = 0;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch };
      sync();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (drag && drag.id === event.pointerId) {
        yaw = drag.yaw + (event.clientX - drag.x) * 0.009;
        pitch = clamp(drag.pitch + (event.clientY - drag.y) * 0.004);
        resetButton.hidden = false;
        draw();
      } else if (!paused && !reduced.matches && event.pointerType === 'mouse') {
        target = (event.offsetX / canvas.clientWidth - 0.5) * 0.16;
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      target = 0;
    },
    { signal },
  );
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      drag = undefined;
      sync();
    },
    { signal },
  );
  canvas.addEventListener(
    'keydown',
    (event) => {
      switch (event.key) {
        case 'ArrowLeft':
          yaw -= 0.18;
          break;
        case 'ArrowRight':
          yaw += 0.18;
          break;
        case 'ArrowUp':
          pitch = clamp(pitch - 0.1);
          break;
        case 'ArrowDown':
          pitch = clamp(pitch + 0.1);
          break;
        case 'Home':
          reset();
          break;
        default:
          return;
      }
      event.preventDefault();
      resetButton.hidden = event.key === 'Home';
      change = 1;
      draw();
    },
    { signal },
  );

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !started) void start();
    sync();
  });
  observer.observe(stage);
  const size = new ResizeObserver(() => {
    const cssWidth = stage.clientWidth;
    width = Math.min(1440, Math.round(cssWidth * Math.min(devicePixelRatio, 2)));
    height = Math.round((width * 5) / 6);
    sync();
  });
  size.observe(stage);
  document.addEventListener('visibilitychange', sync, { signal });
  window.addEventListener(
    'scroll',
    () => {
      if (visible && !paused && !reduced.matches) depth = Math.min(1, scrollY / stage.clientHeight);
    },
    { signal, passive: true },
  );
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      worker?.terminate();
    },
    { once: true },
  );

  let started = false;

  function fallback() {
    worker?.terminate();
    worker = undefined;
    live = ready = false;
    cancelAnimationFrame(frame);
    showPoster();
  }

  async function start() {
    started = true;
    if (!canvas.transferControlToOffscreen || typeof Worker === 'undefined') return;
    // Let the initial art paint first, even on a slow connection.
    await poster.decode().catch(() => {});
    if (signal.aborted) return;
    try {
      worker = new Worker(new URL('./home-scene.js', import.meta.url), { type: 'module' });
      worker.onerror = fallback;
      worker.onmessage = ({ data }) => {
        if (data === 'fallback') return fallback();
        if (data === 'ready') {
          ready = true;
          sync();
          return;
        }
        busy = false;
        if (live && !paused && slowFrames < 4) {
          slowFrames = performance.now() - sentAt > 60 ? slowFrames + 1 : 0;
        }
        if (renderTarget === selected && !poster.hidden) {
          canvas.hidden = false;
          poster.hidden = true;
          live = true;
          stage.dataset.live = '';
        }
        if (pending && visible && !document.hidden) draw();
      };
      const offscreen = canvas.transferControlToOffscreen();
      const sources = buttons.map((button) => button.dataset.screen!);
      worker.postMessage({ canvas: offscreen, sources }, [offscreen]);
    } catch {
      fallback();
    }
  }
}
