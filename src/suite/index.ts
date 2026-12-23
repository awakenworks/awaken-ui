/**
 * Layer 4 — Awaken Suite-Specific Governance & Navigation Patterns (`@awaken/ui/suite`).
 * Patterns that encode Awaken suite organizational concepts (dual-identity delegation,
 * personal authorization rules, suite product switcher). Explicitly isolated from
 * L2 core primitives so core UI stays 100% domain-neutral.
 */
export {
  AppShell,
  type AppShellLabels,
  type AppShellProps,
} from "./app-shell.js";
export {
  DelegationStamp,
  type DelegationExecutionState,
  type DelegationStampLabels,
  type DelegationStampProps,
  type DelegationStampStateCopy,
} from "./delegation-stamp.js";
export {
  PersonalRuleCard,
  type PersonalRuleCardLabels,
  type PersonalRuleCardProps,
  type PersonalRuleMode,
} from "./personal-rule-card.js";
export {
  SuiteHeaderBar,
  type SuiteHeaderBarProps,
  type SuiteHeaderSurface,
} from "./suite-header-bar.js";
export {
  SuiteSwitcher,
  type SuiteSwitcherDestination,
  type SuiteSwitcherLinkProps,
  type SuiteSwitcherProduct,
  type SuiteSwitcherProps,
} from "./suite-switcher.js";
