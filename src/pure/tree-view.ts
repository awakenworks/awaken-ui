export interface TreeNodeData {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean | undefined;
  readonly children?: readonly TreeNodeData[] | undefined;
}

export interface FlattenedTreeNode<Node extends TreeNodeData = TreeNodeData> {
  readonly node: Node;
  readonly id: string;
  readonly depth: number;
  readonly parentId: string | null;
  readonly hasChildren: boolean;
  readonly isExpanded: boolean;
  readonly indexInParent: number;
  readonly siblingCount: number;
}

/**
 * Flatten a tree into its currently visible WAI-ARIA `treeitem` sequence,
 * respecting expanded node IDs and optional case-insensitive search filtering
 * (which automatically retains matching ancestors).
 */
export function flattenVisibleTree<Node extends TreeNodeData>(
  nodes: readonly Node[],
  expandedIds: ReadonlySet<string>,
  query = "",
): readonly FlattenedTreeNode<Node>[] {
  const trimmed = query.trim().toLowerCase();
  const filteredNodes = trimmed ? filterTreeNodes(nodes, trimmed) : nodes;
  const result: FlattenedTreeNode<Node>[] = [];

  function walk(list: readonly Node[], depth: number, parentId: string | null) {
    for (let index = 0; index < list.length; index += 1) {
      const node = list[index]!;
      const children = (node.children ?? []) as readonly Node[];
      const hasChildren = children.length > 0;
      const isExpanded = hasChildren && (Boolean(trimmed) || expandedIds.has(node.id));
      result.push({
        node,
        id: node.id,
        depth,
        parentId,
        hasChildren,
        isExpanded,
        indexInParent: index,
        siblingCount: list.length,
      });
      if (isExpanded) {
        walk(children, depth + 1, node.id);
      }
    }
  }

  walk(filteredNodes, 1, null);
  return result;
}

function filterTreeNodes<Node extends TreeNodeData>(
  nodes: readonly Node[],
  lowerQuery: string,
): readonly Node[] {
  const kept: Node[] = [];
  for (const node of nodes) {
    const matchesSelf = node.label.toLowerCase().includes(lowerQuery);
    const children = (node.children ?? []) as readonly Node[];
    if (matchesSelf) {
      kept.push(node);
      continue;
    }
    const matchingChildren = filterTreeNodes(children, lowerQuery);
    if (matchingChildren.length > 0) {
      kept.push({ ...node, children: matchingChildren });
    }
  }
  return kept;
}

/** Collect every expandable branch node ID in a tree (for Expand All actions). */
export function collectExpandableTreeIds<Node extends TreeNodeData>(
  nodes: readonly Node[],
): string[] {
  const ids: string[] = [];
  function walk(list: readonly Node[]) {
    for (const node of list) {
      const children = (node.children ?? []) as readonly Node[];
      if (children.length > 0) {
        ids.push(node.id);
        walk(children);
      }
    }
  }
  walk(nodes);
  return ids;
}
