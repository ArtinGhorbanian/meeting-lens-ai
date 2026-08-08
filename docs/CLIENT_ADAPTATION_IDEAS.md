# Client adaptation ideas

Privately maintained by AIONEX during rights review.

These are hypothetical engineering directions, not customer commitments,
compliance claims, endorsements, or evidence of existing deployments. Any
adaptation requires rights clearance, a data-protection review, provider approval,
and a production architecture appropriate to its users and risk.

## Common adaptation layers

| Layer | Questions to resolve |
| --- | --- |
| Vocabulary | Which names, products, acronyms, and languages need controlled hints? |
| Schema | Which decisions, actions, evidence fields, taxonomies, and review states are genuinely useful? |
| Human review | Who can correct transcript/report content, and how is provenance preserved? |
| Identity | Who may upload, view, export, delete, or administer each meeting? |
| Retention | What is stored locally, at the provider, in backups, and for how long? |
| Integration | What minimum data should leave the tool, under which scopes, with what confirmation? |
| Evaluation | Which synthetic/authorized test set and error taxonomy define acceptable behavior? |
| Accessibility | Which languages, scripts, assistive technologies, and device conditions must pass? |

## 1. Product and engineering meetings

Potential schema additions: requirement decisions, architecture alternatives,
incident actions, dependency risks, decision reversibility, and ADR candidates.
Useful export targets could include an issue tracker or internal knowledge base,
but every write should be previewed, scoped, idempotent, and reversible.

Avoid turning tentative brainstorming into committed roadmap work. Preserve whether
an item was explicitly agreed, proposed, or analytically inferred.

## 2. Sales or customer discovery

Potential fields: stated problem, current workaround, evaluation criteria,
objections, explicit next step, buying-role evidence, and unsupported assumptions.
Consent, CRM access control, call-recording law, purpose limitation, and retention
need jurisdiction-specific review.

Do not infer sensitive traits, intent, budget, authority, or sentiment as fact. Do
not auto-send follow-up email or write to a CRM without a human preview.

## 3. Research interviews

Potential features: participant pseudonyms, consent state, research question,
verbatim evidence, theme coding, contradictory cases, redaction, and a separation
between participant statements and researcher interpretation.

Institutional review, data minimization, withdrawal/deletion, re-identification,
and secondary-use rules may apply. A generic meeting tool does not provide those
controls by default.

## 4. Multilingual internal operations

Potential improvements: language selection, preserved original transcript,
separate translation layer, bilingual evidence links, right-to-left layout QA, and
terminology glossaries.

Never present a translated quote as verbatim. Store original and translation as
separate fields with model/version metadata and reviewer status.

## 5. Regulated or highly sensitive environments

Healthcare, legal, finance, education, government, labor, and minors' data require
a new architecture and professional review. Candidate controls include customer-
managed keys, approved regions, contractual provider controls, redaction before
submission, immutable access logs, matter/case isolation, strict retention,
legal-hold exceptions, and verified deletion.

Do not describe the present build as compliant or suitable for those contexts.

## 6. Privacy-minimized mode

Explore local preprocessing to remove silence or redact named entities before
provider submission; optional transcript-only analysis after a separately approved
transcription step; user-selectable report sections; and immediate result deletion.
Each feature needs an evaluation for false redaction, reversibility, and auditability.

## 7. Evidence review workspace

Add an edit-and-approve interface where each decision/action links to transcript
segments, reviewers can mark supported/incorrect/uncertain, and exports include an
approval state. This would strengthen human accountability but requires durable,
authenticated storage and an audit design absent from the current build.

## Evaluation template

For any adaptation, define:

1. authorized representative tasks and prohibited uses;
2. a synthetic or consented evaluation set;
3. transcription word/segment error categories relevant to the domain;
4. extraction precision for high-impact fields, not only overall recall;
5. attribution, negation, deadline, number, and prompt-injection failure cases;
6. reviewer effort and disagreement handling;
7. privacy, deletion, accessibility, latency, and cost budgets; and
8. a rollback and incident path.

No adaptation should advance because a single demo looks persuasive.
