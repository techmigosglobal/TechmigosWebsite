import { mountHomeImmersive } from './home-immersive';

export function mountHome(home: HTMLElement) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const menu = home.querySelector('details')!;
  const dialog = home.querySelector('dialog')!;
  home.querySelector('[data-consult]')!.addEventListener(
    'click',
    (event) => {
      if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey))
        return;
      event.preventDefault();
      dialog.showModal();
      void import('./public-runtime.js').catch(() => {});
    },
    { signal },
  );
  dialog.querySelector('.close')!.addEventListener('click', () => dialog.close(), { signal });
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary')!.focus();
      }
    },
    { signal },
  );
  document.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && (!menu.contains(event.target) || event.target.closest('a')))
        menu.open = false;
    },
    { signal },
  );

  mountHomeImmersive(home, signal);
  // Animate only visible artwork. Sections remain readable before JS starts.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  for (const tile of home.querySelectorAll<HTMLElement>('.tile')) {
    tile.addEventListener(
      'pointermove',
      (event) => {
        if (!pointer.matches || reduced.matches) return;
        const rect = tile.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        tile.style.setProperty('--lean', 'rotateX(' + -y * 7 + 'deg) rotateY(' + x * 9 + 'deg)');
      },
      { signal },
    );
    tile.addEventListener('pointerleave', () => tile.style.removeProperty('--lean'), { signal });
  }
  const entries = new IntersectionObserver(
    (items) => {
      for (const item of items) {
        if (!item.isIntersecting) continue;
        entries.unobserve(item.target);
        if (reduced.matches) continue;
        const delay =
          item.target.matches('.tile') && innerWidth > 860
            ? Array.from(item.target.parentElement!.children).indexOf(item.target) * 85
            : 0;
        item.target.animate(
          [
            { transform: 'perspective(950px) translateY(28px) rotateX(5deg)', opacity: 0.65 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 740, delay, fill: 'backwards', easing: 'cubic-bezier(.18,.72,.2,1)' },
        );
      }
    },
    { threshold: 0.08 },
  );
  home.querySelectorAll('.tile,.accent,.service,.invitation h2').forEach((el) => entries.observe(el));

  // Quick consultation form wired to existing Firebase bridge
  const form = home.querySelector<HTMLFormElement>('#home-contact-form');
  const submitBtn = home.querySelector<HTMLButtonElement>('#home-contact-submit');
  const statusEl = home.querySelector<HTMLElement>('#home-contact-status');
  form?.addEventListener(
    'submit',
    async (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const formData = new FormData(form);
      if (String(formData.get('company_website') || '').trim()) {
        if (statusEl) {
          statusEl.removeAttribute('data-error');
          statusEl.textContent = "Thanks! We'll be in touch within 24 hours.";
        }
        form.reset();
        return;
      }
      await import('./public-runtime.js').catch(() => {});
      const firebase = window.tmFirebase;
      if (!firebase) {
        if (statusEl) {
          statusEl.setAttribute('data-error', '');
          statusEl.textContent = 'Form unavailable right now. Please email info@techmigos.com.';
        }
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      try {
        const { error } = await firebase.from('contact_leads').insert([
          {
            name: String(formData.get('name') || ''),
            email: String(formData.get('email') || ''),
            company: '',
            service: String(formData.get('service') || ''),
            budget: '',
            message: String(formData.get('message') || ''),
            source_path: '/',
          },
        ]);
        if (error) throw new Error(error.message || 'Request failed.');
        if (statusEl) {
          statusEl.removeAttribute('data-error');
          statusEl.textContent = "Consultation requested! We'll reply within 24 hours.";
        }
        form.reset();
      } catch (err) {
        if (statusEl) {
          statusEl.setAttribute('data-error', '');
          statusEl.textContent =
            err instanceof Error ? err.message : 'Something went wrong. Please email info@techmigos.com.';
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    },
    { signal },
  );

  return () => {
    entries.disconnect();
    listeners.abort();
  };
}
