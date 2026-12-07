/* A local email composer: nothing is submitted or saved by the website. */
(() => {
  'use strict';
  const form = document.getElementById('contact-composer');
  if (!form) return;
  const purpose = form.querySelector('#contact-purpose');
  const message = form.querySelector('#contact-message');
  const subject = form.querySelector('#contact-subject');
  const draftLink = form.querySelector('#contact-draft-link');
  const status = form.querySelector('#draft-status');
  const copy = form.querySelector('[data-copy-draft]');
  const reset = form.querySelector('[data-reset-draft]');
  const email = 'rbjayswal52@gmail.com';
  const templates = {
    research: {subject: 'Research discussion — Rabi Jayswal', body: 'Hello Rabi,\n\nI would like to discuss a research opportunity.\n\nTopic or research question:\nInstitution or team:\nRelevant project or background:\nTimeline:\n\nBest regards,\n'},
    internship: {subject: 'Engineering internship — Rabi Jayswal', body: 'Hello Rabi,\n\nI would like to discuss an engineering internship.\n\nOrganization and location:\nRole and technical focus:\nExpected dates and duration:\nNext steps:\n\nBest regards,\n'},
    engineering: {subject: 'Engineering collaboration — Rabi Jayswal', body: 'Hello Rabi,\n\nI have an engineering project to discuss.\n\nProblem we are working on:\nCurrent stage:\nHelp or collaboration needed:\nTimeline:\n\nBest regards,\n'},
    creative: {subject: 'Design or video collaboration — Rabi Jayswal', body: 'Hello Rabi,\n\nI would like to discuss a creative collaboration.\n\nOrganization or event:\nAudience and intended message:\nDesign or video deliverables:\nDeadline and available materials:\n\nBest regards,\n'}
  };
  let active = 'research';
  let changed = false;
  function updateLink() {
    draftLink.href = `mailto:${email}?subject=${encodeURIComponent(subject.value)}&body=${encodeURIComponent(message.value)}`;
  }
  function applyTemplate(key) {
    active = Object.hasOwn(templates, key) ? key : 'research';
    purpose.value = active;
    subject.value = templates[active].subject;
    message.value = templates[active].body;
    changed = false;
    updateLink();
  }
  const requested = new URLSearchParams(window.location.search).get('purpose');
  applyTemplate(requested);
  form.hidden = false;
  const fallback = document.getElementById('contact-fallback');
  if (fallback) fallback.hidden = true;
  form.addEventListener('submit', (event) => event.preventDefault());
  purpose.addEventListener('change', () => {
    if (changed) {
      active = purpose.value;
      subject.value = templates[active].subject;
      status.textContent = 'Subject updated. Your message is kept; use “Use this template” to replace it.';
      updateLink();
    } else {
      applyTemplate(purpose.value);
      status.textContent = 'Email template updated.';
    }
  });
  [subject, message].forEach((control) => control.addEventListener('input', () => {
    changed = true;
    status.textContent = '';
    updateLink();
  }));
  reset.addEventListener('click', () => {
    applyTemplate(purpose.value);
    status.textContent = 'The selected template is ready to edit.';
  });
  copy.addEventListener('click', async () => {
    const draft = `To: ${email}\nSubject: ${subject.value}\n\n${message.value}`;
    try {
      if (!window.isSecureContext || !navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(draft);
      status.textContent = 'Email draft copied. Paste it into your email app.';
    } catch {
      message.focus();
      message.select();
      status.textContent = `Message selected. Copy it, then send to ${email} with the subject above.`;
    }
  });
})();
