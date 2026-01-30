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
    outcome,

    // 👇 NEW FLAGS
    approved: false,
    overridden: false,
    learningEnabled: false
  };

  decisionMemory.push(decision);
  console.log("🧠 Decision recorded:", decision);
  return decision;
}

// Similarity search (ONLY approved + learnable decisions)
export function findSimilarDecisionsByScenario(currentScenario, memory) {
  return memory.filter(d =>
    d.learningEnabled === true &&
    d.scenario.conflict === currentScenario.conflict &&
    d.scenario.priorityPattern === currentScenario.priorityPattern
  );
}