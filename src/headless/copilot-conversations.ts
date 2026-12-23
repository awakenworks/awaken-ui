import { useCallback, useMemo, useRef, useState } from "react";

export type CopilotConversationSummary = {
  readonly id: string;
  readonly title: string;
  readonly updatedAt?: string | undefined;
  readonly messageCount?: number | undefined;
  readonly contextLabel?: string | undefined;
  readonly isLocalDraft?: boolean | undefined;
};

export type UseCopilotConversationsOptions = {
  readonly initialConversations?: readonly CopilotConversationSummary[] | undefined;
  readonly initialActiveId?: string | null | undefined;
  readonly defaultTitle?: string | undefined;
  readonly createId?: (() => string) | undefined;
  readonly onSelect?: ((id: string) => void) | undefined;
  readonly onCreate?: ((conversation: CopilotConversationSummary) => void) | undefined;
  readonly onRemove?: ((id: string) => void) | undefined;
};

export type UseCopilotConversationsResult = {
  readonly conversations: readonly CopilotConversationSummary[];
  readonly activeId: string | null;
  readonly activeConversation: CopilotConversationSummary | null;
  readonly selectConversation: (id: string) => void;
  readonly createConversation: (
    overrides?: Partial<Omit<CopilotConversationSummary, "id">> & { readonly id?: string },
  ) => CopilotConversationSummary;
  readonly upsertConversation: (conversation: CopilotConversationSummary) => void;
  readonly renameConversation: (id: string, title: string) => void;
  readonly removeConversation: (id: string) => void;
  readonly hydrateConversations: (remote: readonly CopilotConversationSummary[]) => void;
};

function defaultCreateId(seq: number): string {
  return `conv-${Date.now()}-${seq}`;
}

/**
 * Headless multi-conversation state manager for Copilot shells.
 * Tracks conversation summaries and active selection while guaranteeing that
 * remote hydration never clobbers in-session created or edited conversations.
 */
export function useCopilotConversations({
  initialConversations = [],
  initialActiveId,
  defaultTitle = "New conversation",
  createId,
  onSelect,
  onCreate,
  onRemove,
}: UseCopilotConversationsOptions = {}): UseCopilotConversationsResult {
  const seqRef = useRef(0);
  const inSessionIdsRef = useRef<Set<string>>(new Set());
  const localTitlesRef = useRef<Map<string, string>>(new Map());

  const [conversations, setConversations] = useState<readonly CopilotConversationSummary[]>(() => [
    ...initialConversations,
  ]);
  const [activeId, setActiveId] = useState<string | null>(() => {
    if (initialActiveId !== undefined) return initialActiveId;
    return initialConversations[0]?.id ?? null;
  });

  const activeConversation = useMemo(
    () => (activeId ? conversations.find((item) => item.id === activeId) ?? null : null),
    [activeId, conversations],
  );

  const selectConversation = useCallback(
    (id: string) => {
      setActiveId(id);
      onSelect?.(id);
    },
    [onSelect],
  );

  const createConversation = useCallback(
    (
      overrides?: Partial<Omit<CopilotConversationSummary, "id">> & { readonly id?: string },
    ): CopilotConversationSummary => {
      seqRef.current += 1;
      const id = overrides?.id ?? (createId ? createId() : defaultCreateId(seqRef.current));
      const created: CopilotConversationSummary = {
        id,
        title: overrides?.title ?? defaultTitle,
        updatedAt: overrides?.updatedAt ?? new Date().toISOString(),
        messageCount: overrides?.messageCount ?? 0,
        ...(overrides?.contextLabel !== undefined ? { contextLabel: overrides.contextLabel } : {}),
        isLocalDraft: overrides?.isLocalDraft ?? true,
      };
      inSessionIdsRef.current.add(id);
      setConversations((prev) => [created, ...prev.filter((item) => item.id !== id)]);
      setActiveId(id);
      onCreate?.(created);
      return created;
    },
    [createId, defaultTitle, onCreate],
  );

  const upsertConversation = useCallback((conversation: CopilotConversationSummary) => {
    inSessionIdsRef.current.add(conversation.id);
    setConversations((prev) => {
      const idx = prev.findIndex((item) => item.id === conversation.id);
      if (idx === -1) return [conversation, ...prev];
      const next = [...prev];
      next[idx] = { ...prev[idx], ...conversation };
      return next;
    });
  }, []);

  const renameConversation = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    inSessionIdsRef.current.add(id);
    localTitlesRef.current.set(id, trimmed);
    setConversations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, title: trimmed } : item)),
    );
  }, []);

  const removeConversation = useCallback(
    (id: string) => {
      inSessionIdsRef.current.delete(id);
      localTitlesRef.current.delete(id);
      setConversations((prev) => {
        const next = prev.filter((item) => item.id !== id);
        setActiveId((current) => (current === id ? (next[0]?.id ?? null) : current));
        return next;
      });
      onRemove?.(id);
    },
    [onRemove],
  );

  const hydrateConversations = useCallback((remote: readonly CopilotConversationSummary[]) => {
    setConversations((prev) => {
      const remoteById = new Map<string, CopilotConversationSummary>();
      for (const item of remote) {
        remoteById.set(item.id, item);
      }

      const merged: CopilotConversationSummary[] = [];
      const seen = new Set<string>();

      // Preserve in-session drafts/entries not yet reflected by remote hydration first.
      for (const local of prev) {
        if (!remoteById.has(local.id) && (local.isLocalDraft || inSessionIdsRef.current.has(local.id))) {
          merged.push(local);
          seen.add(local.id);
        }
      }

      // Merge remote entries while preserving local edits and richer message counts.
      for (const remoteItem of remote) {
        if (seen.has(remoteItem.id)) continue;
        seen.add(remoteItem.id);
        const local = prev.find((item) => item.id === remoteItem.id);
        const pinnedTitle = localTitlesRef.current.get(remoteItem.id);
        if (local) {
          const messageCount =
            local.messageCount !== undefined && remoteItem.messageCount !== undefined
              ? Math.max(local.messageCount, remoteItem.messageCount)
              : (remoteItem.messageCount ?? local.messageCount);
          merged.push({
            ...local,
            ...remoteItem,
            title: pinnedTitle ?? remoteItem.title ?? local.title,
            ...(messageCount !== undefined ? { messageCount } : {}),
            isLocalDraft: false,
          });
        } else {
          merged.push({
            ...remoteItem,
            ...(pinnedTitle ? { title: pinnedTitle } : {}),
            isLocalDraft: false,
          });
        }
      }

      setActiveId((current) => {
        if (current && seen.has(current)) return current;
        return merged[0]?.id ?? null;
      });

      return merged;
    });
  }, []);

  return {
    conversations,
    activeId,
    activeConversation,
    selectConversation,
    createConversation,
    upsertConversation,
    renameConversation,
    removeConversation,
    hydrateConversations,
  };
}
