import { DEFAULT_INPUTS, PRESETS, evaluateScenario, parseScenario, scenarioSearch } from './lab-model.js';

const lab = document.querySelector('[data-engineering-lab]');
if (lab) {
  const form = lab.querySelector('#lab-controls');
  const controls = {
    distanceA: form.elements.namedItem('distanceA'),
    distanceB: form.elements.namedItem('distanceB'),
    threshold: form.elements.namedItem('threshold'),
    faultA: form.elements.namedItem('faultA'),
    faultB: form.elements.namedItem('faultB')
  };
  const live = lab.querySelector('#lab-announcement');
  const shareStatus = lab.querySelector('#lab-share-status');
  const shareFallback = lab.querySelector('#lab-share-fallback');
  const shareInput = lab.querySelector('#lab-share-url');
  let announcementTimer;
  let current;

  function setInputs(inputs) {
    controls.distanceA.value = inputs.distanceA;
    controls.distanceB.value = inputs.distanceB;
    controls.threshold.value = inputs.threshold;
    controls.faultA.checked = inputs.faultA;
    controls.faultB.checked = inputs.faultB;
  }

  function readInputs() {
    return {
      distanceA: Number(controls.distanceA.value), distanceB: Number(controls.distanceB.value),
      threshold: Number(controls.threshold.value), faultA: controls.faultA.checked, faultB: controls.faultB.checked
    };
  }

  function update(announce = true) {
    current = evaluateScenario(readInputs());
    const { inputs } = current;
    lab.dataset.state = current.code;
    lab.querySelector('#lab-state-heading').textContent = current.heading;
    lab.querySelector('#lab-compact-heading').textContent = current.heading;
    lab.querySelector('#lab-state-description').textContent = current.description;
    for (const side of ['A', 'B']) {
      const value = inputs[`distance${side}`];
      const fault = inputs[`fault${side}`];
      const signal = current[`signal${side}`];
      const detected = current[`detected${side}`];
      lab.querySelector(`#distance-${side.toLowerCase()}-value`).value = `${value} cm`;
      lab.querySelector(`#reading-${side.toLowerCase()}`).textContent = fault ? 'Unavailable' : `${value} cm · ${detected ? 'detected' : 'outside threshold'}`;
      lab.querySelector(`#sensor-${side.toLowerCase()}-state`).textContent = fault ? 'Reading ignored while unavailable' : `Detected at ${inputs.threshold} cm or closer`;
      controls[`distance${side}`].setAttribute('aria-valuetext', `${value} centimetres${fault ? ', ignored because sensor is unavailable' : ''}`);
      const panel = lab.querySelector(`#signal-${side.toLowerCase()}`);
      panel.dataset.signal = signal.state;
      panel.querySelector('[data-signal-text]').textContent = signal.text;
      panel.querySelector('[data-signal-detail]').textContent = signal.detail;
      const vehicle = lab.querySelector(`#vehicle-${side.toLowerCase()}`);
      // Keep the full marker above the approach label at the range maximum.
      vehicle.style.transform = `translateY(${Math.round(value / 500 * 100)}px)`;
      vehicle.classList.toggle('lab-vehicle-unknown', fault);
      lab.querySelector(`#diagram-sensor-${side.toLowerCase()}`).dataset.sensor = fault ? 'unknown' : detected ? 'detected' : 'idle';
    }
    lab.querySelector('#threshold-value').value = `${inputs.threshold} cm`;
    controls.threshold.setAttribute('aria-valuetext', `${inputs.threshold} centimetres; readings at this distance or closer are detected`);
    lab.querySelector('#road-description').textContent = `Illustrative U-shaped road with a sensor on each approach. ${current.heading}. ${current.description}`;
    for (const button of lab.querySelectorAll('[data-preset]')) {
      const preset = PRESETS[button.dataset.preset];
      button.setAttribute('aria-pressed', String(Object.keys(DEFAULT_INPUTS).every(key => inputs[key] === preset[key])));
    }
    for (const row of document.querySelectorAll('#decision-rules [data-rule]')) row.classList.toggle('is-current-rule', row.dataset.rule === current.code);
    shareStatus.textContent = '';
    shareFallback.hidden = true;
    clearTimeout(announcementTimer);
    if (announce) announcementTimer = window.setTimeout(() => {
      live.textContent = `${current.heading}. A display: ${current.signalA.text}. B display: ${current.signalB.text}.`;
    }, 260);
  }

  const initial = parseScenario(window.location.search);
  setInputs(initial.inputs);
  update(false);
  if (initial.hadInvalidValues) lab.querySelector('#lab-link-notice').hidden = false;
  lab.querySelector('[data-lab-controls]').hidden = false;
  form.hidden = false;
  lab.classList.add('is-lab-ready');
  lab.querySelector('[data-lab-static-note]').hidden = true;

  form.addEventListener('input', () => update());
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', event => {
    event.preventDefault();
    setInputs(DEFAULT_INPUTS);
    update();
  });
  lab.querySelectorAll('[data-preset]').forEach(button => button.addEventListener('click', () => {
    setInputs(PRESETS[button.dataset.preset]);
    update();
  }));
  lab.querySelector('#lab-copy-link').addEventListener('click', async () => {
    const url = new URL(window.location.href);
    url.search = scenarioSearch(current.inputs);
    url.hash = 'simulation';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url.href);
      shareStatus.textContent = 'Scenario link copied.';
    } catch {
      shareInput.value = url.href;
      shareFallback.hidden = false;
      shareInput.focus();
      shareInput.select();
      shareStatus.textContent = 'Select and copy the scenario link below.';
    }
  });
}
