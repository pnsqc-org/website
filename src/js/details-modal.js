(() => {
  const createModalController = (refs) => {
    const { modal, panel, body, titleEl, labelEl, subtitleEl, closeButton, backdrop } = refs;
    if ([modal, panel, body, titleEl, labelEl, closeButton, backdrop].some((element) => !element)) {
      return null;
    }

    let lastFocused = null;
    let currentTemplateId = '';

    const closeModal = () => {
      if (modal.classList.contains('hidden')) return;

      modal.classList.add('hidden');
      document.body.classList.remove('overflow-hidden');
      body.replaceChildren();
      currentTemplateId = '';

      if (lastFocused instanceof HTMLElement) {
        lastFocused.focus();
      }
      lastFocused = null;
    };

    const openModal = ({
      content,
      title = 'Details',
      label = 'Overview',
      subtitle = '',
      trigger,
      templateId = '',
    } = {}) => {
      body.replaceChildren(...(content ? [content] : []));
      titleEl.textContent = title;
      labelEl.textContent = label;
      if (subtitleEl) {
        subtitleEl.textContent = subtitle;
        subtitleEl.hidden = !subtitle;
      }
      lastFocused = trigger instanceof HTMLElement ? trigger : document.activeElement;
      currentTemplateId = templateId;

      modal.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');
      closeButton.focus();
    };

    const refreshModal = ({ templateId } = {}) => {
      if (!templateId || templateId !== currentTemplateId || modal.classList.contains('hidden')) {
        return;
      }
      const template = document.getElementById(templateId);
      if (!(template instanceof HTMLTemplateElement)) return;
      body.replaceChildren(template.content.cloneNode(true));
    };

    closeButton.addEventListener('click', closeModal);
    backdrop.addEventListener('click', closeModal);
    modal.addEventListener('click', (event) => !panel.contains(event.target) && closeModal());

    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        const controls = [
          ...panel.querySelectorAll('a[href], button, input, select, textarea, [tabindex]'),
        ].filter((el) => el.tabIndex >= 0 && !el.disabled && !el.closest('[hidden], .hidden'));
        const first = controls[0];
        const last = controls.at(-1);
        if (first && event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (last && !event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
      }
    });

    return { closeModal, openModal, refreshModal };
  };

  const buildModalRefs = (modal, prefix) => ({
    modal,
    panel: modal?.querySelector(`[data-${prefix}-panel]`),
    body: modal?.querySelector(`[data-${prefix}-body]`),
    titleEl: modal?.querySelector(`[data-${prefix}-title]`),
    labelEl: modal?.querySelector(`[data-${prefix}-label]`),
    subtitleEl: modal?.querySelector(`[data-${prefix}-subtitle]`),
    closeButton: modal?.querySelector(`[data-${prefix}-close]`),
    backdrop: modal?.querySelector(`[data-${prefix}-backdrop]`),
  });

  const createModalControllerFromRoot = (modal, prefix) =>
    createModalController(buildModalRefs(modal, prefix));

  const createDetailsModalShell = () => {
    if (!document.body) return null;

    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-50 hidden';
    modal.setAttribute('data-details-modal', '');
    modal.innerHTML = `
      <div class="modal-backdrop" data-details-modal-backdrop></div>
      <div class="modal-shell">
        <div
          class="modal-panel modal-panel--solid"
          role="dialog"
          aria-modal="true"
          aria-labelledby="details-modal-title"
          data-details-modal-panel
        >
          <div class="modal-header">
            <div>
              <p class="modal-label" data-details-modal-label>Details</p>
              <h3 id="details-modal-title" class="modal-title" data-details-modal-title>
                Details
              </h3>
              <p class="modal-subtitle" data-details-modal-subtitle hidden></p>
            </div>
            <button
              type="button"
              class="modal-close"
              aria-label="Close details"
              data-details-modal-close
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6 6 18"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>
          <div class="modal-body" data-details-modal-body></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  };

  window.PNSQCModal = {
    ...(window.PNSQCModal || {}),
    buildModalRefs,
    createModalController,
    createModalControllerFromRoot,
    createDetailsModalShell,
  };

  const detailsModal = document.querySelector('[data-details-modal]') || createDetailsModalShell();
  const modalController = createModalControllerFromRoot(detailsModal, 'details-modal');
  if (!modalController) return;

  document.addEventListener('click', (event) => {
    const trigger =
      event.target instanceof Element ? event.target.closest('[data-details-modal-open]') : null;
    if (!trigger) return;

    const templateId = trigger.getAttribute('data-details-modal-open');
    const template = templateId ? document.getElementById(templateId) : null;
    if (!(template instanceof HTMLTemplateElement)) return;

    modalController.openModal({
      content: template.content.cloneNode(true),
      title: trigger.getAttribute('data-details-modal-title') || 'Details',
      label: trigger.getAttribute('data-details-modal-label') || 'Overview',
      subtitle: trigger.getAttribute('data-details-modal-subtitle') || '',
      trigger,
      templateId,
    });
  });

  document.addEventListener('pnsqc:details-modal-refresh', (event) => {
    modalController.refreshModal({ templateId: event.detail?.templateId || '' });
  });
})();
