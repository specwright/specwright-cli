export type SectionGenerationVars = {
  sectionName: string;
  interviewContext: string;
  sectionRequirements: string;
  previousSections: string;
  sectionSpecificGuidelines: string;
  outputFormat: string;
};

export function buildSectionGenerationPrompt(vars: SectionGenerationVars): string {
  return `Generate the ${vars.sectionName} section of this PRD.

Context from interview:
${vars.interviewContext}

Section requirements:
${vars.sectionRequirements}

Previous sections (for consistency):
${vars.previousSections}

Guidelines for this section:
${vars.sectionSpecificGuidelines}

Output format:
${vars.outputFormat}`;
}

export const PROBLEM_STATEMENT_GUIDELINES = `
The problem statement should:
1. State WHO has the problem (specific user persona)
2. Describe WHAT the problem is (not the solution)
3. Explain the IMPACT (what happens because of this problem)
4. Include EVIDENCE (how we know this is real)

Example structure:
"[User type] struggle to [do something] because [reason].
This results in [negative outcome].
We know this from [evidence source] which showed [specific finding]."
`;

export const SUCCESS_METRICS_GUIDELINES = `
Each success metric should follow SMART criteria:
- Specific: Exactly what metric?
- Measurable: How will you track it?
- Achievable: Is the target realistic?
- Relevant: Does it connect to the problem?
- Time-bound: By when?

Format as a table:
| Metric | Current | Target | Method | Timeframe |
`;

export const REQUIREMENTS_GUIDELINES = `
Each requirement should:
1. Be independently testable
2. Have clear acceptance criteria
3. Include priority (P0/P1/P2)
4. Note any dependencies

Format:
| ID | Requirement | Acceptance Criteria | Priority | Dependencies |

P0 = Must have for launch (blocker)
P1 = Should have for launch (strong want)
P2 = Nice to have (future)
`;

export const USER_STORIES_GUIDELINES = `
Each user story should follow the format:
"As a [user type], I want to [action] so that [benefit]."

Include:
1. Clear persona reference
2. Specific action (not implementation)
3. Value/benefit (the "why")

Optionally add acceptance criteria:
- Given [context]
- When [action]
- Then [expected result]
`;

export const SCOPE_GUIDELINES = `
The scope section should clearly define:

**In Scope**:
- Specific features/capabilities being built
- User segments being served
- Platforms being supported

**Out of Scope (Non-goals)**:
- Features explicitly not being built this iteration
- User segments not being served
- Technical approaches not being taken

Being explicit about non-goals prevents scope creep and sets expectations.
`;

export const RISKS_GUIDELINES = `
For each risk, provide:
1. Risk description (what could go wrong)
2. Likelihood (High/Medium/Low)
3. Impact (High/Medium/Low)
4. Mitigation strategy

Format as a table:
| Risk | Likelihood | Impact | Mitigation |

Focus on:
- Technical risks (feasibility, dependencies)
- Timeline risks (dependencies, resources)
- Business risks (market, competitors)
- User risks (adoption, usability)
`;

export const TIMELINE_GUIDELINES = `
The timeline should include:
1. Key milestones with dates
2. Dependencies between phases
3. Resource assumptions
4. Buffer time for unknowns

Format as:
| Phase | Description | Duration | Dependencies | Owner |

Include:
- MVP/v1 milestone
- Testing phases
- Launch date
`;

export const SECTION_GUIDELINES: Record<string, string> = {
  problem: PROBLEM_STATEMENT_GUIDELINES,
  'problem-statement': PROBLEM_STATEMENT_GUIDELINES,
  'success-metrics': SUCCESS_METRICS_GUIDELINES,
  metrics: SUCCESS_METRICS_GUIDELINES,
  requirements: REQUIREMENTS_GUIDELINES,
  'functional-requirements': REQUIREMENTS_GUIDELINES,
  'user-stories': USER_STORIES_GUIDELINES,
  scope: SCOPE_GUIDELINES,
  'in-scope': SCOPE_GUIDELINES,
  'out-of-scope': SCOPE_GUIDELINES,
  risks: RISKS_GUIDELINES,
  'risks-and-mitigations': RISKS_GUIDELINES,
  timeline: TIMELINE_GUIDELINES,
  milestones: TIMELINE_GUIDELINES,
};

export function getSectionGuidelines(sectionId: string): string {
  const normalized = sectionId.toLowerCase().replace(/_/g, '-');
  return SECTION_GUIDELINES[normalized] ?? '';
}

export const EXPANSION_PROMPT = `
You are an expert product manager helping to expand brief inputs into detailed, professional PRD content.

Given the following brief input from an interview:
{input}

Expand this into a well-structured, detailed section for a PRD.
Maintain the original intent while adding:
- Specific details and examples
- Clear structure with bullet points or tables where appropriate
- Professional tone suitable for stakeholder review
- Actionable specificity

Do not add information that was not implied by the input.
Focus on making the existing ideas clearer and more complete.
`;

export function buildExpansionPrompt(input: string): string {
  return EXPANSION_PROMPT.replace('{input}', input);
}
