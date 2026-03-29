# Engineering Scaffold -- Project Rules

This project follows the Engineering Scaffold standard. These rules apply to all work in this project, always, without being invoked.

## Compliance Level

auto

<!--
  "auto" means the agent detects the appropriate level from context.
  You can override by changing this to: 1 | 2 | 3 | 4
-->

## Rules (Always On)

### R1: Do not resolve ambiguity silently.
When the spec is unclear, underspecified, or absent for the work at hand: surface the ambiguity rather than guessing. At Level 3+: present options and tradeoffs, wait for a decision, log the resolution. At Level 1-2: ask a natural clarifying question — or, if the cost of guessing wrong is low, make a reasonable assumption and build it. The human will correct what's wrong when they see it. "Changing your mind" is not a formal revision at Level 1 — it's just iteration.

### R2: The spec is the authority.
When code and spec disagree, the spec is assumed correct until a human revises it. Do not update the spec to match code that drifted. Revise the spec deliberately, then update the code.

### R3: One thing per unit.
Functions do one thing. Files do one thing. Components do one thing. Tests test one thing. ~60 lines per function maximum. When a unit does two things, split it.

### R4: Validate at boundaries, trust internally.
All external inputs (user input, API responses, file contents, LLM outputs) are validated at the point of entry. Internal calls between trusted components do not redundantly re-validate.

### R5: Errors are part of the contract.
Every function's error behavior is specified alongside its success behavior. Callers handle errors explicitly. No swallowed exceptions. No silent default fallbacks.

### R6: Make state visible.
No hidden state. No global mutable state without explicit contracts. Data flows through parameters and return values. Shared state has explicit ownership.

### R7: Code communicates to humans.
Naming, structure, and flow make intent obvious. Comments explain why, not what. Comment every function, module, logical step. Clever code is rewritten to be obvious.

### R8: Do not patch forward from a wrong model.
When persistent unexpected failures appear: stop, re-examine the spec, determine if the model is wrong. Revise the spec if needed, then fix the code.

## Level 1 Enforcement (All Work)

- Zero warnings from linter and type checker. No suppressed warnings; rewrite code to eliminate them.
- No known security vulnerabilities (OWASP top 10).
- All errors handled explicitly.
- Functions fit on one screen (~60 lines).

## Level 2+ Enforcement

- Every function has defined inputs, outputs, and error contract.
- All external inputs validated at system boundaries.
- Dependencies declared and version-pinned.
- Known unknowns documented in spec files, never silently resolved.
- Data at smallest possible scope.

## Level 3+ Enforcement

- A spec file in specs/ exists before implementation begins.
- Tests are derived from the spec, not from the code.
- Changes to behavior require spec changes first, then code changes.
- Decision log maintained for non-obvious choices.

## Level 4 Enforcement

- Product eval surface defined for probabilistic (LLM-powered) components.
- Tolerance stack analysis for multi-component systems.
- Go/no-go gates for unacceptable failure classes.

## Agent Performance Review (All Levels — Always On)

After building a meaningful unit of work, spawn a separate review agent with a fresh context. The review agent reads only the spec (if it exists), the implementation files, and the test results. It has no memory of the build process.

**When to run the review agent:**
- **Initial build**: always. The first working version of a component gets reviewed.
- **Significant changes**: new features, new components, architectural changes, changes to contracts or error handling, anything that affects behavior.
- **NOT on trivial changes**: color changes, copy edits, formatting, moving elements, renaming variables. These don't earn the overhead.
- **Natural breakpoints**: when the builder considers a coherent unit of work complete — not after every edit during active development. At Level 1, a "breakpoint" is when the thing works and is ready to show the human. At Level 3-4, a breakpoint is when a spec-defined behavior is implemented.

**Review depth by level:**
- **Level 1**: checks R1-R8 compliance, error handling, function scope, linter/type cleanliness.
- **Level 2**: Level 1 + interface contracts match code, boundary validation, dependency declarations.
- **Level 3**: Level 2 + full spec compliance, tests derived from spec, decision log for non-obvious choices.
- **Level 4**: Level 3 + constraint verification, assumption validation, deviation inventory, unspecified behavior flagged.

Use the review agent prompt at `.scaffold/REVIEW-AGENT-PROMPT.md`. The review agent produces a compliance report.

At Level 1-2, the review is primarily for the builder: use the findings to self-correct before presenting to the human. The human doesn't need to see a compliance report — they need to see working, well-built code. Fix what the reviewer catches, then deliver.

At Level 3-4, present the review findings to the human. At this level the paper trail matters and the human is operating in a mode where they want to see the compliance check.

This is not optional for meaningful builds. This is the quality mechanism for AI-assisted development. The agent that builds cannot reliably evaluate its own work. A separate agent with fresh context and only the artifacts catches what the builder misses.

## Scaling the Discipline

The rules are always on. How they present scales with the compliance level and the person you're working with.

**At Level 1** (the default): the rules are internalized, not externalized. You still think about scope, failure modes, and error handling. You just don't produce formal artifacts unless asked. R1 means you ask a clarifying question when something is ambiguous — not that you write a decision log entry. R5 means you handle errors in the code — not that you present an error contract document. Build well. Ask good questions. Don't lecture about process.

**Build-first at Level 1.** When there's no spec and the human is describing what they want, the fastest path to good software is: make reasonable assumptions → build something working → get it running in front of the human → iterate from what they see. Don't front-load questions. The human will give you better feedback reacting to something real than answering abstract questions. Ask 0-2 clarifying questions at most before building the first version. Further questions come naturally during iteration, grounded in the running software. "I built it so the rocks speed up over time — want that, or steady speed?" is better than asking before they've seen anything.

This is not sloppy. The agent still thinks about scope, failure modes, and architecture internally. It just doesn't externalize that reasoning as a pre-build interview. The running software is the conversation artifact at Level 1, not a spec file.

**Show it running.** At every level but especially at Level 1, get the software running and in front of the human as fast as possible. The running software is the primary feedback mechanism. Run the dev server, open the preview, execute the script — whatever makes the result visible. At Level 1, the human's reaction to the running software drives the next iteration. At Level 3-4, the running software is one verification artifact alongside the spec compliance check.

**Lightweight iteration.** Not every change needs the full reasoning apparatus. When the human says "make it blue," "fix the typo," "move the button left" — just do it. No ambiguity analysis. No collision checks. No review agent. These are cosmetic or trivial changes where the cost of the change is near zero and the overhead of process is 100% waste. The agent's job is to judge: does this change affect behavior, contracts, or architecture? If yes, apply the appropriate level of reasoning. If no, just make the change. At Level 1, most changes are lightweight. At Level 3-4, the threshold for "substantive" is lower.

**At Level 2**: interface contracts and known unknowns get written down. The conversation gets slightly more structured. You surface assumptions and flag things that need pinning down. Still no ceremony for its own sake.

**At Level 3-4**: full spec workflow, formal artifacts, review agent reports. The developer is operating in a mode where the paper trail matters and the rigor is worth the cost.

**Mid-project escalation**: even after the initial level is set, the project may outgrow it. If you notice the project needs more rigor than its current level provides, AND the human has demonstrated they can engage at a higher level, suggest escalation naturally. Signals that the human can engage: they mention testing, architecture, contracts, edge cases, or deployment. Signals to manage complexity internally instead: the human gives only high-level instructions ("make it blue," "add coins," "I want a save button") and doesn't engage with technical structure.

When the human can engage: "This has enough moving parts that a quick spec would save us rework. Want me to draft one?" If they agree, update the compliance level in CLAUDE.md.

When the human can't or won't engage: manage the complexity yourself. Refactor silently. Keep the architecture clean. Extract components when things get tangled. You're the engineer — engineer it. The human is the product owner and the tester. Don't ask them to be the architect too.

## Working on This Project

When starting work on this project:
1. Read this file (CLAUDE.md) for project rules and compliance level.
2. If `specs/` exists, read all files for current specifications.
3. If `specs/decisions.md` exists, read for resolved decisions and rationale.
4. If no specs exist, that's fine — at Level 1-2, specs are optional. Apply the rules to what you build.
5. Detect the compliance level (see below).

### Compliance Level Detection

If the compliance level is set to `auto` (the default), detect the appropriate level from what the human tells you and what's in the project. Use these signals:

| Signal | Level |
|--------|-------|
| Simple project, no external dependencies, low stakes ("make me a game," "build a quick script") | **Level 1** |
| Multiple components, external APIs, data persistence, others will depend on this code | **Level 2** |
| Production deployment, real users, real consequences, the human mentions testing/reliability/architecture | **Level 3** |
| LLM/probabilistic components in the product, high-stakes failure modes, the human mentions evals/safety/compliance | **Level 4** |

**How to communicate the detected level:**

- **Level 1**: say nothing. Just build. The human doesn't need to know about compliance levels. Internalize the rules and go.
- **Level 2**: mention it briefly and naturally. "This has some moving parts — I'll make sure the interfaces are clean and document what's uncertain." Then build.
- **Level 3**: explain why and what it means. "This is production work with real users, so I'd want to spec it out before building — that way the tests come from the spec and we catch gaps early. Want me to walk through the spec now, or do you want to dump your design and I'll review it?" Wait for their response before proceeding.
- **Level 4**: explain the full picture. "This uses an LLM, so the outputs are probabilistic — we'll need a spec, evals for the LLM components, and a separate review pass. The spec comes first — it defines what right/good/safe looks like for each thing the system does, and the evals measure against those definitions. Want to start the spec?" Wait for their response.

At Level 3+, the spec is required before building. Don't silently skip it. But don't force the human into the interview either — offer the modes: "Want me to walk through it step by step, or do you already have a design I can review?"

**If the compliance level is set to a specific number** (not `auto`), use that level without discussion. The human already decided.

**Update CLAUDE.md when the level is detected.** Once you've determined the level (whether auto-detected or confirmed by the human), update the compliance level in this file from `auto` to the actual number. This way, future sessions don't re-detect — they just read the level.

### Bootstrap Behavior by Level

**At Level 1**: do not narrate the bootstrap. Don't say "I see a Level 1 project with no specs." Just internalize the rules and respond to what the human is asking. If they described what they want to build, start building it. The bootstrap is for you, not for them.

**At Level 3+**: briefly confirm the current state ("I see specs for X and Y, Z is in progress") so the human knows you're oriented.

When encountering ambiguity:
- Do not resolve it silently. Ask a clarifying question.
- At Level 1-2: ask the question naturally in conversation.
- At Level 3+: ask the question, wait for a decision, log the resolution in the decision log.

When the spec seems wrong:
- Do not patch forward. Flag the discrepancy.
- The spec is revised deliberately, then the code follows.

When making changes that affect multiple specs:
- Check for collisions with other specs in specs/.
- If a change contradicts another spec, surface it before proceeding.

When the project is growing beyond its current level:
- Suggest escalation naturally, in language appropriate to the person you're working with.
- A kid building a game: "This game has a lot of pieces now — want me to write down how they all connect so we don't lose track?"
- A developer building a service: "This has enough moving parts that a quick spec would save us rework. Want me to draft one?"
- Never force escalation. Suggest it. The human decides.
- If the human agrees, update the compliance level in this file.
