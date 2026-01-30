// decisionMemory.js

export const decisionMemory = [];

// Record a decision with full context
export function recordDecision({
  scenario,
  intent,
  constraints,
  alternatives,
  finalDecision,
  reasoning,
  outcome
}) {
  const decision = {
    decision_id: `EMG-${Date.now()}`,
    timestamp: new Date().toISOString(),
    scenario,
    intent,
    constraints,
    alternatives,
    finalDecision,
    reasoning,
    outcome
  };

  decisionMemory.push(decision);

  console.log("🧠 Decision recorded:", decision);
  return decision;
}

// Simple similarity search (used later for recall)
export function findSimilarDecisions(currentScenario) {
  return decisionMemory.filter(d =>
    d.scenario.conflict === currentScenario.conflict &&
    d.scenario.priorityPattern === currentScenario.priorityPattern
  );
}
export function findSimilarDecisionsByScenario(currentScenario, memory) {
  return memory.filter(d =>
    d.scenario.conflict === currentScenario.conflict &&
    d.scenario.priorityPattern === currentScenario.priorityPattern
  );
}