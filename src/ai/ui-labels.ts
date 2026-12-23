export type AiAssistUiLabels = {
  readonly generate?: string | undefined;
  readonly optimize?: string | undefined;
  readonly generating?: string | undefined;
  readonly title?: string | undefined;
  readonly streaming?: string | undefined;
  readonly errorTitle?: string | undefined;
  readonly selectAll?: string | undefined;
  readonly clearAll?: string | undefined;
  readonly refinePlaceholder?: string | undefined;
  readonly refineSubmit?: string | undefined;
  readonly customInstructionPlaceholder?: string | undefined;
  readonly customInstructionSubmit?: string | undefined;
  readonly apply?: string | undefined;
  readonly retry?: string | undefined;
  readonly dismiss?: string | undefined;
  readonly undo?: string | undefined;
  readonly continueInCopilot?: string | undefined;
  readonly addedBadge?: string | undefined;
  readonly changedBadge?: string | undefined;
};

export type InlineObjectUiLabels = {
  readonly submit?: string | undefined;
  readonly submitting?: string | undefined;
  readonly dismiss?: string | undefined;
  readonly retry?: string | undefined;
  readonly open?: string | undefined;
  readonly statusStreaming?: string | undefined;
  readonly statusEditing?: string | undefined;
  readonly statusSubmitting?: string | undefined;
  readonly statusCommitted?: string | undefined;
  readonly statusError?: string | undefined;
  readonly statusDismissed?: string | undefined;
};

export type CopilotDockUiLabels = {
  readonly closeLabel?: string | undefined;
  readonly dismissContextSwitchLabel?: string | undefined;
  readonly enterFocusModeLabel?: string | undefined;
  readonly exitFocusModeLabel?: string | undefined;
};

export type AttachmentsUiLabels = {
  readonly attachFiles?: string | undefined;
  readonly dropFiles?: string | undefined;
  readonly removeAttachment?: string | undefined;
  readonly retryAttachment?: string | undefined;
  readonly uploading?: string | undefined;
  readonly queued?: string | undefined;
  readonly uploadError?: string | undefined;
  readonly startRecording?: string | undefined;
  readonly stopRecording?: string | undefined;
  readonly cancelRecording?: string | undefined;
  readonly recording?: string | undefined;
  readonly voiceUnsupported?: string | undefined;
  readonly openImage?: string | undefined;
  readonly downloadFile?: string | undefined;
  readonly audioLabel?: string | undefined;
};

export type VerifiedCitationUiLabels = {
  readonly regionLabel?: string | undefined;
  readonly verifiedLabel?: string | undefined;
  readonly unverifiedLabel?: string | undefined;
};

export type DraftHandoffUiLabels = {
  readonly conflictMessage?: string | undefined;
  readonly replaceAction?: string | undefined;
  readonly keepAction?: string | undefined;
};

declare module "../core/primitives/ui-labels.js" {
  interface UiLabelsExtension {
    readonly aiAssist?: AiAssistUiLabels | undefined;
    readonly inlineObject?: InlineObjectUiLabels | undefined;
    readonly copilotDock?: CopilotDockUiLabels | undefined;
    readonly attachments?: AttachmentsUiLabels | undefined;
    readonly verifiedCitation?: VerifiedCitationUiLabels | undefined;
    readonly draftHandoff?: DraftHandoffUiLabels | undefined;
  }
}
