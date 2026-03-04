/**
 * Condition evaluation engine.
 *
 * Supported syntax:
 *   - "submit"             → always true (unconditional)
 *   - "field=='value'"     → field equals string value
 *   - "field==true"        → field is truthy
 *   - "field==false"       → field is falsy
 */
export function evaluateCondition(
  condition: string,
  data: Record<string, unknown>
): boolean {
  if (condition === "submit") return true;

  const match = condition.match(/^(\w+)==(.+)$/);
  if (!match) return false;

  const [, fieldName, rawExpected] = match;
  const actual = data[fieldName];

  // Boolean comparison
  if (rawExpected === "true") {
    return actual === true || actual === "true";
  }
  if (rawExpected === "false") {
    return actual === false || actual === "false" || actual === "" || actual === undefined || actual === null;
  }

  // String comparison (strip quotes)
  const expected = rawExpected.replace(/^['"]|['"]$/g, "");
  return String(actual) === expected;
}

/**
 * Given a list of steps from a screen and the current form data,
 * return only the steps whose conditions are satisfied.
 */
export function getAvailableTransitions(
  steps: { condition: string; label: string; [key: string]: unknown }[],
  data: Record<string, unknown>
) {
  return steps.filter((step) => evaluateCondition(step.condition, data));
}
