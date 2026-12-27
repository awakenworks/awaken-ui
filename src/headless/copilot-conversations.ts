import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";

export type CopilotConversationSummary = {
  readonly id: string;
  readonly title: string;
  readonly updatedAt?: string | undefined;
  readonly messageCount?: number | undefined;
  readonly contextLabel?: string | undefined;
  readonly isLocalDraft?: boolean | undefined;
};

export type CopilotConversationSnapshot = {
  readonly conversations: readonly CopilotConversationSummary[];
  readonly activeId: string | null;
};

export type CopilotConversationStore = {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => CopilotConversationSnapshot;
  readonly setActiveId: (id: string | null) => void;
  readonly setConversations: (
    updater:
      | readonly CopilotConversationSummary[]
      | ((prev: readonly CopilotConversationSummary[]) => readonly CopilotConversationSummary[]),
    nextActiveId?: string | null | ((current: string | null, next: readonly CopilotConversationSummary[]) => string | null),
  ) => void;
};

export type UseCopilotConversationsOptions = {
  readonly initialConversations?: readonly CopilotConversationSummary[] | undefined;
  readonly initialActiveId?: string | null | undefined;
  /** Optional shared external store so multiple mounted views (e.g., full page + CopilotDock) stay in sync. */
  readonly store?: CopilotConversationStore | undefined;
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
 * Creates a lightweight reactive store compatible with `useSyncExternalStore`
 * so full-screen chat pages and persistent `CopilotDock` surfaces share one
 * authoritative conversation list without stale snapshots.
 */
export function createCopilotConversationStore(
  initialConversations: readonly CopilotConversationSummary[] = [],
  initialActiveId?: string | null,
): CopilotConversationStore {
  let snapshot: CopilotConversationSnapshot = {
    conversations: [...initialConversations],
    activeId: initialActiveId !== undefined ? initialActiveId : (initialConversations[0]?.id ?? null),
  };
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    setActiveId: (id) => {
      if (snapshot.activeId === id) return;
      snapshot = { ...snapshot, activeId: id };
      emit();
    },
    setConversations: (updater, nextActiveId) => {
      const nextList = typeof updater === "function" ? updater(snapshot.conversations) : [...updater];
      const resolvedActive =
        typeof nextActiveId === "function"
          ? nextActiveId(snapshot.activeId, nextList)
          : nextActiveId !== undefined
            ? nextActiveId
            : snapshot.activeId;
      snapshot = { conversations: nextList, activeId: resolvedActive };
      emit();
    },
  };
}

const EMPTY_SNAPSHOT: CopilotConversationSnapshot = { conversations: [], activeId: null };
const NOOP_SUBSCRIBE = () => () => undefined;

/**
 * Headless multi-conversation state manager for Copilot shells.
 * Tracks conversation summaries and active selection while guaranteeing that
 * remote hydration never clobbers in-session created or edited conversations.
 * Pass `store` (via `createCopilotConversationStore`) to share state across views.
 */
export function useCopilotConversations({
  initialConversations = [],
  initialActiveId,
  store,
  defaultTitle = "New conversation",
  createId,
  onSelect,
  onCreate,
  onRemove,
}: UseCopilotConversationsOptions = {}): UseCopilotConversationsResult {
  const seqRef = useRef(0);
  const inSessionIdsRef = useRef<Set<string>>(new Set());
  const localTitlesRef = useRef<Map<string, string>>(new Map());

  const [localConversations, setLocalConversations] = useState<readonly CopilotConversationSummary[]>(() => [
    ...initialConversations,
  ]);
  const [localActiveId, setLocalActiveId] = useState<string | null>(() => {
    if (initialActiveId !== undefined) return initialActiveId;
    return initialConversations[0]?.id ?? null;
  });

  const externalSnapshot = useSyncExternalStore(
    store ? store.subscribe : NOOP_SUBSCRIBE,
    store ? store.getSnapshot : () => EMPTY_SNAPSHOT,
    store ? store.getSnapshot : () => EMPTY_SNAPSHOT,
  );

  const conversations = store ? externalSnapshot.conversations : localConversations;
  const activeId = store ? externalSnapshot.activeId : localActiveId;

  const activeConversation = useMemo(
    () => (activeId ? conversations.find((item) => item.id === activeId) ?? null : null),
    [activeId, conversations],
  );

  const selectConversation = useCallback(
    (id: string) => {
      if (store) store.setActiveId(id);
      else setLocalActiveId(id);
      onSelect?.(id);
    },
    [store, onSelect],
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
      const updater = (prev: readonly CopilotConversationSummary[]) => [
        created,
        ...prev.filter((item) => item.id !== id),
      ];
      if (store) {
        store.setConversations(updater, id);
      } else {
        setLocalConversations(updater);
        setLocalActiveId(id);
      }
      onCreate?.(created);
      return created;
    },
    [createId, defaultTitle, onCreate, store],
  );

  const upsertConversation = useCallback((conversation: CopilotConversationSummary) => {
    inSessionIdsRef.current.add(conversation.id);
    const updater = (prev: readonly CopilotConversationSummary[]) => {
      const idx = prev.findIndex((item) => item.id === conversation.id);
      if (idx === -1) return [conversation, ...prev];
      const next = [...prev];
      next[idx] = { ...prev[idx], ...conversation };
      return next;
    };
    if (store) store.setConversations(updater);
    else setLocalConversations(updater);
  }, [store]);

  const renameConversation = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    inSessionIdsRef.current.add(id);
    localTitlesRef.current.set(id, trimmed);
    const updater = (prev: readonly CopilotConversationSummary[]) =>
      prev.map((item) => (item.id === id ? { ...item, title: trimmed } : item));
    if (store) store.setConversations(updater);
    else setLocalConversations(updater);
  }, [store]);

  const removeConversation = useCallback(
    (id: string) => {
      inSessionIdsRef.current.delete(id);
      localTitlesRef.current.delete(id);
      if (store) {
        store.setConversations(
          (prev) => prev.filter((item) => item.id !== id),
          (current, next) => (current === id ? (next[0]?.id ?? null) : current),
        );
      } else {
        setLocalConversations((prev) => {
          const next = prev.filter((item) => item.id !== id);
          setLocalActiveId((current) => (current === id ? (next[0]?.id ?? null) : current));
          return next;
        });
      }
      onRemove?.(id);
    },
    [onRemove, store],
  );

  const hydrateConversations = useCallback((remote: readonly CopilotConversationSummary[]) => {
    const mergeRemote = (prev: readonly CopilotConversationSummary[]): CopilotConversationSummary[] => {
      const remoteById = new Map<string, CopilotConversationSummary>();
      for (const item of remote) remoteById.set(item.id, item);

      const merged: CopilotConversationSummary[] = [];
      const seen = new Set<string>();

      for (const local of prev) {
        if (!remoteById.has(local.id) && (local.isLocalDraft || inSessionIdsRef.current.has(local.id))) {
          merged.push(local);
          seen.add(local.id);
        }
      }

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
      return merged;
    };

    if (store) {
      store.setConversations(mergeRemote, (current, next) =>
        current && next.some((item) => item.id === current) ? current : (next[0]?.id ?? null),
      );
    } else {
      setLocalConversations((prev) => {
        const merged = mergeRemote(prev);
        setLocalActiveId((current) =>
          current && merged.some((item) => item.id === current) ? current : (merged[0]?.id ?? null),
        );
        return merged;
      });
    }
  }, [store]);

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
