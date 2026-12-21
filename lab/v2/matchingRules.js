export const defaultMatching = Object.freeze({
  ready: 85,
  potential: 65,
  required: 30,
  experience: 20,
  projects: 20,
  domain: 10,
  grade: 10,
  preferred: 5,
  recency: 5,
});

export const criteria = Object.keys(defaultMatching).filter(
  key => key !== 'ready' && key !== 'potential',
);
export const totalWeight = rules => criteria.reduce((sum, key) => sum + Number(rules[key]), 0);

export function matchingError(rules) {
  if (!rules || Object.keys(rules).length !== Object.keys(defaultMatching).length ||
      Object.keys(defaultMatching).some(key =>
        !Number.isInteger(rules[key]) || rules[key] < 0 || rules[key] > 100))
    return 'range';
  if (rules.potential >= rules.ready) return 'threshold';
  if (totalWeight(rules) !== 100) return 'total';
  return null;
}

export function matchingRules(db) {
  return matchingError(db?.matchingRules) ? defaultMatching : db.matchingRules;
}
