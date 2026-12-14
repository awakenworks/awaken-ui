/**
 * Layer 3 — Conversational & Copilot AI Patterns (`@awaken/ui/ai`).
 * Product-neutral AI chat, tool-call observation, copilot docking, draft handoff,
 * and verified citation primitives. Built strictly atop L0–L2.
 */
export {
  ChatComposer,
  isComposerSubmitShortcut,
  resizeComposerToContent,
  useAutoGrowingComposer,
  type ChatComposerProps,
  type ChatComposerSendMode,
} from "../chat/composer.js";
export {
  ChatMessageList,
  CHAT_STICK_THRESHOLD,
  isNearChatBottom,
  type ChatMessageListProps,
} from "../chat/message-list.js";
export {
  ChatMessage,
  formatChatTime,
  type ChatMessageProps,
} from "../chat/message.js";
export {
  ToolCallCard,
  ToolCallGroup,
  aggregateToolCallTone,
  type ToolCallCardProps,
  type ToolCallGroupProps,
  type ToolCallLabels,
} from "../chat/tool-call.js";
export {
  ChatThinking,
  ReasoningBlock,
  type ChatThinkingProps,
  type ReasoningBlockProps,
} from "../chat/status.js";
export { ChatApproval, type ChatApprovalProps } from "../chat/approval.js";
export { useChatDraft } from "../chat/draft.js";
export type {
  ChatMessageView,
  ChatRole,
  ToolCallTone,
  ToolCallView,
} from "../chat/model.js";
export {
  ChatMarkdown,
  hasMarkdown,
  renderSafeMarkdown,
  type ChatMarkdownProps,
} from "../chat/markdown.js";
export {
  ChatDraftHandoffBanner,
  CopilotDock,
  type ChatDraftHandoffBannerProps,
  type ChatDraftHandoffLabels,
  type CopilotDockLabels,
  type CopilotDockProps,
} from "../chat/copilot-dock.js";
export {
  VerifiedCitationBar,
  type VerifiedCitationBarProps,
  type VerifiedCitationLabels,
  type VerifiedCitationLinkProps,
} from "../chat/verified-citations.js";
