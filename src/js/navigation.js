(() => {
  const header = document.getElementById('main-header');
  if (!header) return;
  const desktopSelector = '[data-dropdown-root], [data-submenu-root]';
  const rootSelector = `${desktopSelector}, [data-nav-mobile-root]`;
  const menuSelector = '[data-dropdown-menu], [data-submenu-menu], [data-nav-mobile-menu]';
  const roots = [...header.querySelectorAll(rootSelector)];
  const controls = new Map();
  const mainToggle = document.getElementById('mobile-menu-btn');
  const mainMenu = document.getElementById('mobile-menu');

  for (const root of roots) {
    const toggle = root.querySelector('[data-nav-toggle]');
    const menu = document.getElementById(toggle?.getAttribute('aria-controls'));
    if (toggle && menu) controls.set(root, { toggle, menu });
  }

  function isOpen(root) {
    return controls.get(root)?.toggle.getAttribute('aria-expanded') === 'true';
  }

  function setOpen(root, open) {
    const control = controls.get(root);
    if (!control) return;
    const { toggle, menu } = control;
    toggle.setAttribute('aria-expanded', String(open));
    if (root.hasAttribute('data-nav-mobile-root')) {
      menu.classList.toggle('hidden', !open);
      toggle.querySelector('svg')?.classList.toggle('rotate-180', open);
    } else {
      root.setAttribute('data-nav-open', String(open));
    }
    if (!open) {
      for (const descendant of root.querySelectorAll(rootSelector)) setOpen(descendant, false);
    }
  }

  function setMainOpen(open, restoreFocus = false) {
    if (!mainToggle || !mainMenu) return;
    mainToggle.setAttribute('aria-expanded', String(open));
    mainMenu.classList.toggle('hidden', !open);
    if (!open) {
      for (const root of mainMenu.querySelectorAll('[data-nav-mobile-root]')) setOpen(root, false);
      if (restoreFocus) mainToggle.focus();
    }
  }

  function siblings(root) {
    const { menu } = controls.get(root);
    return [...menu.querySelectorAll('a, button')].filter(
      (el) => el.closest(menuSelector) === menu,
    );
  }

  for (const [root, { toggle }] of controls) {
    toggle.addEventListener('click', () => {
      // A linked dropdown keeps native navigation; keyboard users can open it
      // with Space or ArrowDown without following its destination.
      if (toggle.tagName === 'BUTTON') setOpen(root, !isOpen(root));
    });
    if (root.matches(desktopSelector)) {
      root.addEventListener('mouseenter', () => setOpen(root, true));
      root.addEventListener('mouseleave', () => {
        if (!root.contains(document.activeElement)) setOpen(root, false);
      });
      root.addEventListener('focusout', (event) => {
        if (!root.contains(event.relatedTarget) && !root.matches(':hover')) setOpen(root, false);
      });
    }
  }

  mainToggle?.addEventListener('click', () => {
    setMainOpen(mainToggle.getAttribute('aria-expanded') !== 'true');
  });

  header.addEventListener('keydown', (event) => {
    if (!(event.target instanceof Element)) return;
    const root = event.target.closest(rootSelector);
    if (event.key === 'Escape') {
      let current = root;
      while (current && !isOpen(current)) current = current.parentElement.closest(rootSelector);
      if (current) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(current, false);
        controls.get(current).toggle.focus();
      } else if (mainToggle?.getAttribute('aria-expanded') === 'true') {
        event.preventDefault();
        setMainOpen(false, true);
      }
      return;
    }
    if (!root || !controls.has(root)) return;
    const { toggle } = controls.get(root);
    const onToggle = event.target === toggle;
    if (onToggle && ['ArrowDown', 'ArrowUp', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
      setOpen(root, true);
      const links = siblings(root);
      (event.key === 'ArrowUp' ? links.at(-1) : links[0])?.focus();
    } else if (event.key === 'ArrowLeft' && root.hasAttribute('data-submenu-root')) {
      event.preventDefault();
      setOpen(root, false);
      toggle.focus();
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      // When focus is on a submenu toggle, its containing menu owns movement.
      const parent = onToggle ? root.parentElement.closest(rootSelector) : root;
      if (!parent || !controls.has(parent)) return;
      const links = siblings(parent);
      const index = links.indexOf(event.target);
      if (index < 0) return;
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? links.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[next]?.focus();
    }
  });

  document.addEventListener('click', (event) => {
    for (const root of header.querySelectorAll('[data-dropdown-root]')) {
      if (!root.contains(event.target)) setOpen(root, false);
    }
    if (!header.contains(event.target)) setMainOpen(false);
  });

  window.addEventListener('resize', () => {
    // Clear hidden layout state when crossing the existing lg breakpoint.
    if (window.innerWidth >= 1024) setMainOpen(false);
    else for (const root of header.querySelectorAll('[data-dropdown-root]')) setOpen(root, false);
  });
  header.setAttribute('data-nav-ready', '');
})();
