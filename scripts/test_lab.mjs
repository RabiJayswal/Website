/* Run with: node scripts/test_lab.mjs. No packages or browser required.
 * Tests focus on warning direction, boundary behaviour, fault precedence,
 * and whether a shared scenario reproduces the same model inputs.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../assets/v3/lab-model.js', import.meta.url), 'utf8');
const { DEFAULT_INPUTS, PRESETS, evaluateScenario, normalizeInputs, parseScenario, scenarioSearch } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
let checks = 0;
const check = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };

for (const [a, b, code, atA, atB] of [
  [300, 300, 'none', 'idle', 'idle'],
  [70, 300, 'a', 'idle', 'warning'],
  [300, 70, 'b', 'warning', 'idle'],
  [70, 70, 'both', 'warning', 'warning']
]) {
  const state = evaluateScenario({ distanceA: a, distanceB: b, threshold: 120 });
  check([state.code, state.signalA.state, state.signalB.state], [code, atA, atB]);
}
check(evaluateScenario(PRESETS.a).signalB.text, 'Warning: approach A');
check(evaluateScenario(PRESETS.b).signalA.text, 'Warning: approach B');

for (const threshold of [20, 120, 250]) {
  check(evaluateScenario({ distanceA: threshold, distanceB: 500, threshold }).detectedA, true);
  check(evaluateScenario({ distanceA: threshold + 1, distanceB: 500, threshold }).detectedA, false);
  check(evaluateScenario({ distanceA: 0, distanceB: 500, threshold }).detectedA, true);
}

for (const faultA of [false, true]) for (const faultB of [false, true]) {
  if (!faultA && !faultB) continue;
  for (const distanceA of [0, 500]) for (const distanceB of [0, 500]) {
    const state = evaluateScenario({ distanceA, distanceB, threshold: 120, faultA, faultB });
    check(state.code, 'unknown');
    check([state.signalA.state, state.signalB.state], ['unknown', 'unknown']);
    if (faultA) check(state.detectedA, null);
    if (faultB) check(state.detectedB, null);
  }
}

check(normalizeInputs({ distanceA: -12, distanceB: 999, threshold: 0, faultA: 'true' }), { distanceA: 0, distanceB: 500, threshold: 20, faultA: false, faultB: false });
check(normalizeInputs({ distanceA: NaN, distanceB: Infinity, threshold: undefined }), DEFAULT_INPUTS);
check(parseScenario('').inputs, DEFAULT_INPUTS);
for (const input of Object.values(PRESETS)) check(parseScenario(scenarioSearch(input)), { inputs: input, hadInvalidValues: false });
check(parseScenario('?a=0&b=500&threshold=250&faultA=1&faultB=0'), { inputs: { distanceA: 0, distanceB: 500, threshold: 250, faultA: true, faultB: false }, hadInvalidValues: false });
for (const query of ['?a=-1', '?a=501', '?a=', '?a=2.5', '?a=1e2', '?a=NaN', '?a=%3Cscript%3E', '?a=1&a=2', '?threshold=19', '?threshold=251', '?faultA=true', '?faultB=1&faultB=0']) {
  const result = parseScenario(query);
  check(result.hadInvalidValues, true);
  check(result.inputs, DEFAULT_INPUTS);
}
check(parseScenario('?b=70&a=broken&unknown=ignored'), { inputs: { ...DEFAULT_INPUTS, distanceB: 70 }, hadInvalidValues: true });
check(parseScenario('?a=120&b=121&threshold=120').inputs, { ...DEFAULT_INPUTS, distanceA: 120, distanceB: 121 });
console.log(`Passed ${checks} engineering lab checks.`);
