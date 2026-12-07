/* The educational model is deliberately separate from the page and its controls.
 * Distances and thresholds are illustrative inputs, not calibrated sensor data.
 */
export const LIMITS = Object.freeze({ distanceMin: 0, distanceMax: 500, thresholdMin: 20, thresholdMax: 250 });
export const DEFAULT_INPUTS = Object.freeze({ distanceA: 300, distanceB: 300, threshold: 120, faultA: false, faultB: false });
export const PRESETS = Object.freeze({
  none: Object.freeze({ ...DEFAULT_INPUTS }),
  a: Object.freeze({ ...DEFAULT_INPUTS, distanceA: 70 }),
  b: Object.freeze({ ...DEFAULT_INPUTS, distanceB: 70 }),
  both: Object.freeze({ ...DEFAULT_INPUTS, distanceA: 70, distanceB: 90 }),
  fault: Object.freeze({ ...DEFAULT_INPUTS, distanceA: 70, faultB: true })
});

function integer(value, fallback, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function normalizeInputs(input = {}) {
  return {
    distanceA: integer(input.distanceA, DEFAULT_INPUTS.distanceA, LIMITS.distanceMin, LIMITS.distanceMax),
    distanceB: integer(input.distanceB, DEFAULT_INPUTS.distanceB, LIMITS.distanceMin, LIMITS.distanceMax),
    threshold: integer(input.threshold, DEFAULT_INPUTS.threshold, LIMITS.thresholdMin, LIMITS.thresholdMax),
    faultA: input.faultA === true,
    faultB: input.faultB === true
  };
}

export function evaluateScenario(input) {
  const inputs = normalizeInputs(input);
  const detectedA = inputs.faultA ? null : inputs.distanceA <= inputs.threshold;
  const detectedB = inputs.faultB ? null : inputs.distanceB <= inputs.threshold;
  const unavailable = inputs.faultA || inputs.faultB;
  const code = unavailable ? 'unknown' : detectedA && detectedB ? 'both' : detectedA ? 'a' : detectedB ? 'b' : 'none';
  const messages = {
    unknown: ['Detection unavailable', 'At least one sensor is unavailable. This model replaces the normal traffic message with a fault alert on both approaches.'],
    both: ['Both approaches detected', 'Both readings are within the detection threshold. Each approach receives a warning about the other.'],
    a: ['Approach A detected', 'The A reading is within the detection threshold. The warning appears for drivers approaching from B.'],
    b: ['Approach B detected', 'The B reading is within the detection threshold. The warning appears for drivers approaching from A.'],
    none: ['No approach detected', 'Both readings are outside the detection threshold. This only describes these two inputs; it does not establish that the road is clear.']
  };
  const signal = (otherDetected, otherName) => unavailable
    ? { state: 'unknown', text: 'Detection unavailable', detail: 'Fault alert in this model' }
    : otherDetected
      ? { state: 'warning', text: `Warning: approach ${otherName}`, detail: 'An opposing approach is detected' }
      : { state: 'idle', text: 'No opposing approach detected', detail: 'No traffic warning requested' };
  return {
    inputs, code, detectedA, detectedB,
    heading: messages[code][0], description: messages[code][1],
    signalA: signal(detectedB, 'B'), signalB: signal(detectedA, 'A')
  };
}

/* Unknown parameters are ignored. Invalid known parameters fall back separately,
 * so malformed share links cannot become HTML or unexpected model inputs.
 */
export function parseScenario(search = '') {
  const params = new URLSearchParams(search);
  const inputs = { ...DEFAULT_INPUTS };
  let hadInvalidValues = false;
  for (const [parameter, key, min, max] of [
    ['a', 'distanceA', 0, 500], ['b', 'distanceB', 0, 500], ['threshold', 'threshold', 20, 250]
  ]) {
    if (!params.has(parameter)) continue;
    const raw = params.get(parameter);
    const number = Number(raw);
    if (params.getAll(parameter).length !== 1 || !/^\d{1,3}$/.test(raw) || number < min || number > max) {
      hadInvalidValues = true;
    } else inputs[key] = number;
  }
  for (const [parameter, key] of [['faultA', 'faultA'], ['faultB', 'faultB']]) {
    if (!params.has(parameter)) continue;
    const raw = params.get(parameter);
    if (params.getAll(parameter).length !== 1 || (raw !== '0' && raw !== '1')) hadInvalidValues = true;
    else inputs[key] = raw === '1';
  }
  return { inputs, hadInvalidValues };
}

export function scenarioSearch(input) {
  const inputs = normalizeInputs(input);
  const params = new URLSearchParams({ a: String(inputs.distanceA), b: String(inputs.distanceB), threshold: String(inputs.threshold) });
  if (inputs.faultA) params.set('faultA', '1');
  if (inputs.faultB) params.set('faultB', '1');
  return `?${params.toString()}`;
}
