import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const stageDuration = 7500;

export function mountSignalGarden(home: HTMLElement) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const intro = home.querySelector<HTMLElement>('[data-signal-intro]')!;
  const headlines = [...intro.querySelectorAll<HTMLElement>('[data-signal-headline]')];
  const stage = home.querySelector<HTMLElement>('[data-signal-stage]')!;
  const showcaseTabs = [...stage.querySelectorAll<HTMLButtonElement>('[data-signal-showcase-tab]')];
  const showcasePanels = [...stage.querySelectorAll<HTMLElement>('[data-signal-showcase-panel]')];
  const choices = home.querySelector<HTMLElement>('[data-signal-choices]')!;
  const pillThumb = choices.querySelector<HTMLElement>('[data-signal-pill-thumb]');
  const carousel = choices.parentElement!;
  const panelRegion = home.querySelector<HTMLElement>('[data-signal-panels]')!;
  const buttons = [...home.querySelectorAll<HTMLButtonElement>('[data-signal-choice]')];
  const panels = [...home.querySelectorAll<HTMLElement>('[data-signal-panel]')];
  const timelineSteps = [...home.querySelectorAll<HTMLButtonElement>('[data-signal-tstep]')];

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let selected = 0;
  let stageSelected = false;
  let stageVisible = true;
  let carouselHovered = false;
  let timer: number | undefined;
  let userInteractedTimeout: number | undefined;
  let introductionPlayed = false;
  let context: gsap.Context | undefined;
  let panelTween: gsap.core.Tween | undefined;
  let headlineMotion: gsap.core.Timeline | undefined;

  const motionEnabled = () => !reduced.matches;

  function syncShowcase(index: number) {
    showcaseTabs.forEach((tab, i) => tab.setAttribute('aria-selected', String(i === index)));
    showcasePanels.forEach((panel, i) => { panel.hidden = i !== index; });
  }

  function syncPill(index: number) {
    if (pillThumb) pillThumb.style.transform = `translateX(${index * 100}%)`;
    syncShowcase(index);
  }

  function renderHeadline(index: number, animate: boolean) {
    headlineMotion?.revert();
    headlineMotion = undefined;
    headlines.forEach((headline, i) => headline.toggleAttribute('data-active', i === index));
    if (!animate) return;

    const masks = headlines[index].querySelectorAll<HTMLElement>('[data-signal-mask]');
    headlineMotion = gsap.timeline()
      .fromTo(masks, { yPercent: 112, opacity: 0 }, {
        yPercent: 0, opacity: 1, duration: 0.62, stagger: 0.09, ease: 'power3.out', clearProps: 'opacity,transform',
      });
  }

  function select(index: number) {
    if (index === selected) return;
    selected = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
    syncPill(index);
    panelTween?.kill();
    renderHeadline(index, motionEnabled());
    if (motionEnabled()) {
      panelTween = gsap.fromTo(panels[index], { opacity: 0.4, y: 6 }, {
        opacity: 1, y: 0, duration: 0.28, ease: 'power3.out', clearProps: 'opacity,transform',
      });
    }
  }

  function syncPlayback() {
    window.clearTimeout(timer);
    const canPlay = motionEnabled() && !document.hidden;
    const canAdvance = canPlay && stageVisible && !stageSelected && !carouselHovered && !carousel.contains(document.activeElement);
    panelRegion.setAttribute('aria-live', canAdvance ? 'off' : 'polite');
    if (canAdvance) {
      timer = window.setTimeout(() => {
        select((selected + 1) % buttons.length);
        syncPlayback();
      }, stageDuration);
    }
  }

  function configureMotion() {
    panelTween?.kill();
    context?.revert();
    context = undefined;
    renderHeadline(selected, false);
    syncPill(selected);
    if (!motionEnabled()) {
      syncPlayback();
      return;
    }

    context = gsap.context(() => {
      if (!introductionPlayed && window.scrollY < 100) {
        renderHeadline(0, true);
        gsap.from(stage, { y: 20, opacity: 0.3, duration: 0.72, ease: 'power3.out', clearProps: 'opacity,transform' });
      }
      introductionPlayed = true;

      home.querySelectorAll<HTMLElement>('[data-signal-reveal]').forEach((item) => {
        gsap.from(item, {
          y: 18, opacity: 0.35, duration: 0.68, ease: 'power3.out', clearProps: 'opacity,transform',
          scrollTrigger: { trigger: item, start: 'top 90%', once: true },
        });
      });

      for (const selector of ['[data-signal-service]', '[data-signal-card]', '[data-signal-tstep]']) {
        const items = home.querySelectorAll(selector);
        if (!items.length) continue;
        gsap.from(items, {
          y: 16, opacity: 0.55, duration: 0.55, stagger: 0.07,
          ease: 'power3.out', clearProps: 'opacity,transform',
          scrollTrigger: { trigger: items[0], start: 'top 92%', once: true },
        });
      }
    }, home);
    syncPlayback();
  }

  // Interactive vertical timeline steps
  timelineSteps.forEach((btn) => {
    btn.addEventListener('click', () => {
      timelineSteps.forEach((other) => other.toggleAttribute('data-active', other === btn));
    }, { signal });
  });

  // Cursor Spotlight Glow
  home.querySelectorAll<HTMLElement>('[data-signal-spotlight]').forEach((el) => {
    el.addEventListener('pointermove', (event) => {
      if (!pointer.matches || !motionEnabled()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${event.clientX - r.left}px`);
      el.style.setProperty('--my', `${event.clientY - r.top}px`);
    }, { signal });
  });

  // Subtle 3D Tilt on Featured Work & Project Cards (never crops images)
  home.querySelectorAll<HTMLElement>('[data-signal-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (!pointer.matches || !motionEnabled() || event.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const rx = ((event.clientY - r.top) / r.height - 0.5) * -5;
      const ry = ((event.clientX - r.left) / r.width - 0.5) * 5;
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
    }, { signal });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; }, { signal });
  });

  // Magnetic CTA buttons
  home.querySelectorAll<HTMLElement>('[data-signal-magnetic]').forEach((btn) => {
    btn.addEventListener('pointermove', (event) => {
      if (!pointer.matches || !motionEnabled() || event.pointerType !== 'mouse') return;
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(event.clientX - r.left - r.width / 2) * 0.14}px, ${(event.clientY - r.top - r.height / 2) * 0.2}px)`;
    }, { signal });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; }, { signal });
  });

  // Showcase tab switcher
  showcaseTabs.forEach((tab, index) => tab.addEventListener('click', () => {
    stageSelected = true;
    window.clearTimeout(userInteractedTimeout);
    userInteractedTimeout = window.setTimeout(() => {
      stageSelected = false;
      syncPlayback();
    }, 10000);
    syncPlayback();
    syncShowcase(index);
  }, { signal }));

  // Hero phase pill switcher
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    stageSelected = true;
    window.clearTimeout(userInteractedTimeout);
    userInteractedTimeout = window.setTimeout(() => {
      stageSelected = false;
      syncPlayback();
    }, 10000);
    syncPlayback();
    select(index);
  }, { signal }));
  choices.hidden = false;

  carousel.addEventListener('focusin', syncPlayback, { signal });
  carousel.addEventListener('focusout', () => queueMicrotask(() => {
    if (!signal.aborted) syncPlayback();
  }), { signal });
  carousel.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    carouselHovered = true;
    syncPlayback();
  }, { signal });
  carousel.addEventListener('pointerleave', () => {
    carouselHovered = false;
    syncPlayback();
  }, { signal });

  // Quick consultation form wired to existing Firebase bridge
  const form = home.querySelector<HTMLFormElement>('#home-contact-form');
  const submitBtn = home.querySelector<HTMLButtonElement>('#home-contact-submit');
  const statusEl = home.querySelector<HTMLElement>('#home-contact-status');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const formData = new FormData(form);
    if (String(formData.get('company_website') || '').trim()) {
      if (statusEl) { statusEl.removeAttribute('data-error'); statusEl.textContent = "Thanks! We'll be in touch within 24 hours."; }
      form.reset();
      return;
    }
    const firebase = (window as any).tmFirebase;
    if (!firebase) {
      if (statusEl) { statusEl.setAttribute('data-error', ''); statusEl.textContent = 'Form unavailable right now. Please email info@techmigos.com.'; }
      return;
    }
    if (submitBtn) submitBtn.disabled = true;
    try {
      const { error } = await firebase.from('contact_leads').insert([{
        name: String(formData.get('name') || ''),
        email: String(formData.get('email') || ''),
        company: '',
        service: String(formData.get('service') || ''),
        budget: '',
        message: String(formData.get('message') || ''),
        source_path: '/',
      }]);
      if (error) throw new Error(error.message || 'Request failed.');
      if (statusEl) { statusEl.removeAttribute('data-error'); statusEl.textContent = "Consultation requested! We'll reply within 24 hours."; }
      form.reset();
    } catch (err) {
      if (statusEl) {
        statusEl.setAttribute('data-error', '');
        statusEl.textContent = err instanceof Error ? err.message : 'Something went wrong. Please email info@techmigos.com.';
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }, { signal });

  const visibility = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === stage) stageVisible = entry.isIntersecting;
    }
    syncPlayback();
  });
  visibility.observe(stage);
  document.addEventListener('visibilitychange', syncPlayback, { signal });
  reduced.addEventListener('change', configureMotion, { signal });
  pointer.addEventListener('change', configureMotion, { signal });
  configureMotion();

  return () => {
    listeners.abort();
    window.clearTimeout(timer);
    window.clearTimeout(userInteractedTimeout);
    visibility.disconnect();
    panelTween?.kill();
    headlineMotion?.revert();
    context?.revert();
  };
}
