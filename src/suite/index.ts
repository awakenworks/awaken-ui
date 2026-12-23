/**
 * Layer 4 — Awaken Suite-Specific Governance & Navigation Patterns (`@awaken/ui/suite`).
 * Patterns that encode Awaken suite organizational concepts (dual-identity delegation,
 * personal authorization rules, suite product switcher). Explicitly isolated from
 * L2 core primitives so core UI stays 100% domain-neutral.
 */
export {
  DelegationStamp,
  type DelegationExecutionState,
  type DelegationStampLabels,
  type DelegationStampProps,
  type DelegationStampStateCopy,
} from "../glassbox/delegation-stamp.js";
export {
  PersonalRuleCard,
  type PersonalRuleCardLabels,
  type PersonalRuleCardProps,
  type PersonalRuleMode,
} from "../glassbox/personal-rule-card.js";
export {
  SuiteSwitcher,
  type SuiteSwitcherDestination,
  type SuiteSwitcherLinkProps,
  type SuiteSwitcherProduct,
  type SuiteSwitcherProps,
} from "../navigation/suite-switcher.js";
