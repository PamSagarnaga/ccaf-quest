// ============================================================
//  Claude Certified Architect – Professional (CCAR-P)
//  Reference blueprint, authored from the official exam guide
//  (v1.0, effective July 2026). Source of truth for the whole
//  /professional module. Deliberately separate from the
//  Foundations blueprint in src/lib/blueprint.ts — nothing in
//  here is shared with, or imported by, that module.
// ============================================================

export const proExamMeta = {
  code: "CCAR-P",
  credential: "Claude Certified Architect – Professional",
  items: 63,
  minutes: 120,
  passScaled: 720,
  scaleMin: 100,
  scaleMax: 1000,
} as const;

export const proDomains = [
  { number: 1, name: "Solution Design & Architecture", weight: 17, color: "#e0a43b" },
  { number: 2, name: "Claude Models, Prompting & Context Engineering", weight: 13, color: "#4ea1d3" },
  { number: 3, name: "Integration", weight: 19, color: "#b06fd6" },
  { number: 4, name: "Evaluation, Testing & Optimization", weight: 16, color: "#e07a5f" },
  { number: 5, name: "Governance, Safety & Risk Management", weight: 14, color: "#2bbfb8" },
  { number: 6, name: "Stakeholder Communication & Lifecycle Management", weight: 14, color: "#d9638f" },
  { number: 7, name: "Developer Productivity & Operational Enablement", weight: 7, color: "#8fb339" },
] as const;

export const proTasks = [
  // Domain 1
  { code: "1.1", domain: 1, statement: "Translate business problems into Claude-based AI solutions." },
  { code: "1.2", domain: 1, statement: "Design end-to-end architectures (input → processing → output → feedback loops)." },
  { code: "1.3", domain: 1, statement: "Select appropriate architectural patterns (workflow, agentic, augmented LLM)." },
  { code: "1.4", domain: 1, statement: "Design multi-agent systems and orchestration strategies." },
  { code: "1.5", domain: 1, statement: "Apply decomposition techniques for complex problem solving." },
  { code: "1.6", domain: 1, statement: "Align solutions to business value pillars (efficiency, transformation, productivity, cost, performance SLAs)." },
  // Domain 2
  { code: "2.1", domain: 2, statement: "Select appropriate Claude models based on trade-offs." },
  { code: "2.2", domain: 2, statement: "Design system prompts, templates, and guardrails." },
  { code: "2.3", domain: 2, statement: "Apply prompt engineering techniques (zero-shot, few-shot, chain-of-thought)." },
  { code: "2.4", domain: 2, statement: "Optimize context windows and manage token usage." },
  { code: "2.5", domain: 2, statement: "Implement prompt reuse strategies (caching, modular prompts, Skills)." },
  // Domain 3
  { code: "3.1", domain: 3, statement: "Evaluate tool/agent configuration for capability bloat." },
  { code: "3.2", domain: 3, statement: "Analyze authentication and authorization requirements to identify security gaps." },
  { code: "3.3", domain: 3, statement: "Evaluate accuracy-latency trade-offs and justify configuration decisions." },
  { code: "3.4", domain: 3, statement: "Analyze observability challenges and select monitoring strategies at scale." },
  { code: "3.5", domain: 3, statement: "Design a RAG pipeline with appropriate chunking and indexing strategies." },
  { code: "3.6", domain: 3, statement: "Apply retrieval strategies matched to data shape and query pattern." },
  { code: "3.7", domain: 3, statement: "Evaluate connection protocols and select the appropriate integration mechanism (MCP, API/CLI, agent-to-agent)." },
  { code: "3.8", domain: 3, statement: "Evaluate progressive discovery vs. monolithic context strategy." },
  // Domain 4
  { code: "4.1", domain: 4, statement: "Define evaluation metrics (accuracy, latency, cost, safety, security)." },
  { code: "4.2", domain: 4, statement: "Design evaluation datasets and test frameworks using mixed methodologies." },
  { code: "4.3", domain: 4, statement: "Conduct A/B testing and iterative improvements." },
  { code: "4.4", domain: 4, statement: "Diagnose system issues (prompt failure, hallucinations, model mismatch)." },
  { code: "4.5", domain: 4, statement: "Optimize token usage, latency, and cost-performance trade-offs." },
  { code: "4.6", domain: 4, statement: "Monitor system performance using logging and observability tools." },
  // Domain 5
  { code: "5.1", domain: 5, statement: "Implement guardrails and safety controls." },
  { code: "5.2", domain: 5, statement: "Identify risks, limitations, and failure modes of LLM systems." },
  { code: "5.3", domain: 5, statement: "Apply human-in-the-loop validation strategies." },
  { code: "5.4", domain: 5, statement: "Ensure compliance with regulations (e.g., GDPR, HIPAA, FedRAMP)." },
  { code: "5.5", domain: 5, statement: "Address ethical AI considerations (bias, fairness, transparency)." },
  // Domain 6
  { code: "6.1", domain: 6, statement: "Conduct structured discovery and requirement gathering." },
  { code: "6.2", domain: 6, statement: "Communicate architectural decisions and trade-offs." },
  { code: "6.3", domain: 6, statement: "Manage stakeholder feedback loops and expectation alignment (including SLAs)." },
  { code: "6.4", domain: 6, statement: "Document architectures and provide implementation guidance." },
  { code: "6.5", domain: 6, statement: "Support lifecycle phases (discovery, design, handoff, monitoring, iteration)." },
  // Domain 7
  { code: "7.1", domain: 7, statement: "Configure Claude tools and environments for teams (e.g., Claude Code)." },
  { code: "7.2", domain: 7, statement: "Improve developer workflows using AI-assisted tooling." },
  { code: "7.3", domain: 7, statement: "Support debugging and operational issue resolution." },
] as const;

/** Blueprint-weighted item counts for a 63-item exam (sums to 63). */
export const PRO_EXAM_DOMAIN_TARGETS: Record<number, number> = {
  1: 11,
  2: 8,
  3: 12,
  4: 10,
  5: 9,
  6: 9,
  7: 4,
};

export const proDomainByNumber = (n: number) =>
  proDomains.find((d) => d.number === n) ?? proDomains[0];

export const proTaskByCode = (code: string) =>
  proTasks.find((t) => t.code === code);

/** Questions required per objective in the starter bank. */
export const PRO_QUESTIONS_PER_TASK = 2;
