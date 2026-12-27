/**
 * Layer 3 — Conversational & Copilot AI Patterns (`@awaken/ui/ai`).
 * Product-neutral AI chat, tool-call observation, copilot docking, draft handoff,
 * and verified citation primitives. Built strictly atop L0–L2.
 */
export type {
  AiAssistUiLabels,
  AttachmentsUiLabels,
  CopilotDockUiLabels,
  DraftHandoffUiLabels,
  InlineObjectUiLabels,
  VerifiedCitationUiLabels,
} from "./ui-labels.js";
export {
  ChatComposer,
  isComposerSubmitShortcut,
  resizeComposerToContent,
  useAutoGrowingComposer,
  type ChatComposerContainerTag,
  type ChatComposerDensity,
  type ChatComposerProps,
  type ChatComposerSendMode,
  type ChatComposerTestIds,
} from "./composer.js";
export {
  ChatMessageList,
  CHAT_STICK_THRESHOLD,
  isNearChatBottom,
  type ChatMessageListProps,
} from "./message-list.js";
export {
  ChatMessage,
  formatChatTime,
  type ChatMessageProps,
} from "./message.js";
export {
  ToolCallCard,
  ToolCallGroup,
  aggregateToolCallTone,
  type ToolCallCardProps,
  type ToolCallGroupProps,
  type ToolCallLabels,
} from "./tool-call.js";
export {
  ChatThinking,
  ReasoningBlock,
  type ChatThinkingProps,
  type ReasoningBlockProps,
} from "./status.js";
export { ChatApproval, type ChatApprovalProps } from "./approval.js";
export { useChatDraft } from "../headless/chat-draft.js";
export type {
  ChatMessageView,
  ChatRole,
  ToolCallTone,
  ToolCallView,
} from "./model.js";
export {
  ChatMarkdown,
  hasMarkdown,
  renderSafeMarkdown,
  type ChatMarkdownProps,
} from "./markdown.js";
export {
  ChatDraftHandoffBanner,
  CopilotDock,
  type ChatDraftHandoffBannerProps,
  type ChatDraftHandoffLabels,
  type CopilotDockLabels,
  type CopilotDockProps,
} from "./copilot-dock.js";
export {
  VerifiedCitationBar,
  type VerifiedCitationBarProps,
  type VerifiedCitationLabels,
  type VerifiedCitationLinkProps,
} from "./verified-citations.js";
export {
  AiAssistTrigger,
  AiPatchPreview,
  AiUndoStrip,
  type AiAssistTriggerLabels,
  type AiAssistTriggerProps,
  type AiAssistTriggerRequest,
  type AiPatchPreviewLabels,
  type AiPatchPreviewProps,
  type AiUndoStripLabels,
  type AiUndoStripProps,
} from "./ai-assist.js";
export {
  isPatchBlocked,
  type AiAssistPreset,
  type AiFieldPatch,
  type AiPatchGuardrail,
  type AiPatchGuardrailSeverity,
  type AiPatchProposal,
} from "../pure/ai-patch.js";
export {
  useAiPatchSession,
  type AiPatchSessionStatus,
  type AiPatchUndoSnapshot,
  type UseAiPatchSessionOptions,
  type UseAiPatchSessionResult,
} from "../headless/ai-patch.js";
export {
  useCopilotDock,
  useDraftHandoff,
  type IncomingDraftPrompt,
  type UseCopilotDockOptions,
  type UseCopilotDockResult,
  type UseDraftHandoffOptions,
  type UseDraftHandoffResult,
} from "../headless/copilot-dock.js";
export {
  createCopilotConversationStore,
  useCopilotConversations,
  type CopilotConversationSnapshot,
  type CopilotConversationStore,
  type CopilotConversationSummary,
  type UseCopilotConversationsOptions,
  type UseCopilotConversationsResult,
} from "../headless/copilot-conversations.js";
export {
  InlineObjectCard,
  type InlineObjectCardLabels,
  type InlineObjectCardProps,
  type InlineObjectCardStatus,
} from "./inline-object-card.js";
export {
  AttachmentTray,
  MessageAttachments,
  VoiceInputControl,
  formatAttachmentDuration,
  formatAttachmentSize,
  inferAttachmentKind,
  type AttachmentTrayLabels,
  type AttachmentTrayProps,
  type ChatAttachmentItem,
  type ChatAttachmentKind,
  type ChatAttachmentStatus,
  type MessageAttachmentsLabels,
  type MessageAttachmentsProps,
  type VoiceInputControlLabels,
  type VoiceInputControlProps,
  type VoiceInputMode,
} from "./attachments.js";
