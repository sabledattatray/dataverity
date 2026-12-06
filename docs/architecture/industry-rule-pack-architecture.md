# Industry Rule Pack & Smart Column Mapping Architecture

- **Industry Template Schema (`@dataverity/contracts/src/industry.ts`):**
  - Versioned `INDUSTRY_TEMPLATE_SCHEMA_VERSION = '1.0.0'` and `MAPPING_METHODOLOGY_VERSION = '1.0.0'`.
  - Separates reusable `IndustryRuleTemplate` definitions (with `requiredFields`, `optionalFields`, `fieldAliases`, `supportedGrains`, `expectedTypes`, `parameterDefs`, `businessAssumptions`, `confirmationPrompt`, `limitations`, `maturity`) from executable `Rule` instances.
  - Preserves provenance via backward-compatible `Rule.owner` / metadata (`industry:<packId>:<templateId>@<version>`) without breaking existing `RulePackSchema` exports.

- **Smart Column Mapping (`@dataverity/engine/src/industry/mapping.ts`):**
  - Deterministic multi-signal matching using: exact name, normalized name, known field aliases, token Jaccard similarity, `classifyColumns` semantic category, `LogicalType` compatibility, and `ColumnProfile` statistics.
  - Confidence categories: `exact_match`, `strong_candidate`, `possible_candidate`, `ambiguous`, `unmapped`, `incompatible`.
  - Ambiguous multi-candidate fields never auto-map silently; duplicate assignments are flagged.

- **Compatibility & Materialization (`@dataverity/engine/src/industry/compatibility.ts`):**
  - Classifies every template as `ready`, `requires_mapping`, `requires_business_configuration`, `requires_grain_confirmation`, `type_incompatible`, `unsupported`, `already_configured`, or `disabled_by_user`.
  - Validates parameters and expressions against `RuleSchema` and `parseExpression` before producing executable `Rule`s (`createUniqueRuleId` + deduplication + explicit `append` / `replace` modes).
