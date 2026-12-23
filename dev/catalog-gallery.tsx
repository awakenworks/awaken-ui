import { useLayoutEffect, useMemo, useState } from "react";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Chip,
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  CopyButton,
  DataGrid,
  DatePicker,
  DateRangePicker,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  MultiCombobox,
  ResizableSplitPane,
  SearchField,
  StatusPill,
  TreeView,
  type DateRangeValue,
} from "../src/core/index.js";
import { CanvasViewport } from "../src/workbench/index.js";
import familyTheme from "../src/styles/family.css?raw";

const BRANDS = ["works", "agents", "objects", "workforce", "data", "field"] as const;

const MULTI_OPTIONS = [
  { value: "prod", label: "Production", group: "Environments" },
  { value: "staging", label: "Staging", group: "Environments" },
  { value: "dev", label: "Development", group: "Environments" },
  { value: "audit", label: "Audit Trail", group: "Capabilities" },
  { value: "canary", label: "Canary Gate", group: "Capabilities" },
];

const TREE_DATA = [
  {
    id: "workspace",
    label: "Workspace",
    meta: "3",
    children: [
      {
        id: "agents",
        label: "Agents",
        children: [
          { id: "triage", label: "Triage Agent", meta: "v4" },
          { id: "reviewer", label: "Code Reviewer", meta: "v2" },
        ],
      },
      { id: "vaults", label: "Vaults", meta: "locked", disabled: true },
      { id: "skills", label: "Skill Bundles", meta: "12" },
    ],
  },
];

const GRID_ROWS = Array.from({ length: 120 }, (_, i) => ({
  id: `run-${i + 1}`,
  name: `Execution #${String(i + 1).padStart(3, "0")}`,
  status: i % 5 === 0 ? "warning" : "success",
  region: i % 2 === 0 ? "us-east" : "eu-west",
}));

export function CatalogGallery() {
  const params = new URLSearchParams(window.location.search);
  const [brand, setBrand] = useState<(typeof BRANDS)[number]>("agents");
  const [theme, setTheme] = useState<"light" | "dark">(params.get("theme") === "dark" ? "dark" : "light");
  const [dir, setDir] = useState<"ltr" | "rtl">(params.get("dir") === "rtl" ? "rtl" : "ltr");
  const [density, setDensity] = useState<"comfortable" | "compact">(
    params.get("density") === "compact" ? "compact" : "comfortable",
  );
  const [catalogQuery, setCatalogQuery] = useState("");

  const [pinned, setPinned] = useState(true);
  const [menuDensity, setMenuDensity] = useState("comfortable");
  const [selectedEnvs, setSelectedEnvs] = useState<string[]>(["prod", "audit"]);
  const [treeQuery, setTreeQuery] = useState("");
  const [treeSelected, setTreeSelected] = useState<string[]>(["triage"]);
  const [dateValue, setDateValue] = useState<string | null>("2026-12-23");
  const [rangeValue, setRangeValue] = useState<DateRangeValue>({
    start: "2026-12-01",
    end: "2026-12-15",
  });
  const [gridQuery, setGridQuery] = useState("");
  const [gridSort, setGridSort] = useState("name");
  const [gridDir, setGridDir] = useState<"asc" | "desc">("asc");
  const [gridSelected, setGridSelected] = useState<Set<string>>(() => new Set(["run-1"]));
  const [gridHiddenCols, setGridHiddenCols] = useState<Set<string>>(() => new Set());
  const [chips, setChips] = useState(["status:healthy", "tier:core"]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.brand = brand;
    root.dataset.theme = theme;
    root.dataset.density = density;
    root.dir = dir;
  }, [brand, theme, density, dir]);

  const sections = useMemo(
    () => [
      { id: "menus", title: "DropdownMenu & ContextMenu", layer: "L2 @awaken/ui/core", snippet: 'import { DropdownMenu, ContextMenu } from "@awaken/ui/core";' },
      { id: "pickers", title: "MultiCombobox, DatePicker & DateRangePicker", layer: "L2 @awaken/ui/core", snippet: 'import { MultiCombobox, DatePicker, DateRangePicker } from "@awaken/ui/core";' },
      { id: "tree", title: "TreeView & Accordion", layer: "L2 @awaken/ui/core", snippet: 'import { TreeView, Accordion } from "@awaken/ui/core";' },
      { id: "split-grid", title: "ResizableSplitPane & Virtualized DataGrid", layer: "L2 @awaken/ui/core", snippet: 'import { ResizableSplitPane, DataGrid } from "@awaken/ui/core";' },
      { id: "canvas", title: "CanvasViewport", layer: "L3 @awaken/ui/workbench", snippet: 'import { CanvasViewport } from "@awaken/ui/workbench";' },
    ],
    [],
  );

  const visibleIds = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    if (!q) return new Set(sections.map((s) => s.id));
    return new Set(
      sections
        .filter((s) => `${s.title} ${s.layer} ${s.snippet}`.toLowerCase().includes(q))
        .map((s) => s.id),
    );
  }, [catalogQuery, sections]);

  return (
    <main className="gallery" data-catalog-ready="true">
      <style>{familyTheme}</style>
      <header>
        <p className="gallery__eyebrow">Interactive Design System Catalog · L0–L4</p>
        <h1>@awaken/ui Catalog</h1>
        <div className="gallery__row" style={{ flexWrap: "wrap", gap: 8 }}>
          <SearchField
            value={catalogQuery}
            onSearch={setCatalogQuery}
            debounceMs={0}
            placeholder="Filter components…"
          />
          {BRANDS.map((b) => (
            <Button key={b} size="sm" variant={brand === b ? "primary" : "ghost"} onClick={() => setBrand(b)}>
              {b}
            </Button>
          ))}
          <Button size="sm" variant="secondary" onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}>
            Theme: {theme}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDir((d) => (d === "ltr" ? "rtl" : "ltr"))}>
            Dir: {dir}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setDensity((d) => (d === "comfortable" ? "compact" : "comfortable"))}
          >
            Density: {density}
          </Button>
        </div>
      </header>

      {visibleIds.has("menus") ? (
        <Card>
          <CardHeader>
            <h2>DropdownMenu, ContextMenu & Chips</h2>
            <CopyButton value='import { DropdownMenu, ContextMenu, Chip } from "@awaken/ui/core";' label="Copy import" copiedLabel="Copied" />
          </CardHeader>
          <CardBody>
            <div className="gallery__row" style={{ flexWrap: "wrap", gap: 12 }}>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <Button variant="secondary">Open menu</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem shortcut="⌘R">Rename</DropdownMenuItem>
                    <DropdownMenuItem disabled>Archive</DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuCheckboxItem checked={pinned} onCheckedChange={setPinned}>
                    Pinned
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuRadioGroup value={menuDensity} onValueChange={setMenuDensity}>
                    <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem tone="danger">Delete</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <ContextMenu>
                <ContextMenuTrigger>
                  <div
                    style={{
                      padding: "0.5rem 0.75rem",
                      border: "1px dashed var(--ui-color-border-strong)",
                      borderRadius: "var(--ui-radius-control)",
                    }}
                  >
                    Right-click target
                  </div>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <DropdownMenuItem>Inspect node</DropdownMenuItem>
                  <DropdownMenuItem tone="danger">Remove node</DropdownMenuItem>
                </ContextMenuContent>
              </ContextMenu>

              <Badge tone="neutral">12</Badge>
              <StatusPill tone="success">Healthy</StatusPill>
              {chips.map((tag) => (
                <Chip
                  key={tag}
                  tone="info"
                  removeLabel={`Remove ${tag}`}
                  onRemove={() => setChips((prev) => prev.filter((item) => item !== tag))}
                >
                  {tag}
                </Chip>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {visibleIds.has("pickers") ? (
        <Card>
          <CardHeader>
            <h2>MultiCombobox, DatePicker & DateRangePicker</h2>
          </CardHeader>
          <CardBody>
            <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))" }}>
              <MultiCombobox
                label="Target environments"
                options={MULTI_OPTIONS}
                value={selectedEnvs}
                onValueChange={setSelectedEnvs}
                clearable
              />
              <DatePicker
                label="Release date"
                value={dateValue}
                onValueChange={setDateValue}
                locale="en"
                clearable
              />
              <DateRangePicker
                label="Audit window"
                value={rangeValue}
                onValueChange={setRangeValue}
                locale="en"
                clearable
                presets={[
                  { label: "First half Dec", value: { start: "2026-12-01", end: "2026-12-15" } },
                  { label: "Full Dec", value: { start: "2026-12-01", end: "2026-12-31" } },
                ]}
              />
            </div>
          </CardBody>
        </Card>
      ) : null}

      {visibleIds.has("tree") ? (
        <Card>
          <CardHeader>
            <h2>TreeView & Accordion</h2>
          </CardHeader>
          <CardBody>
            <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))" }}>
              <div style={{ display: "grid", gap: 8 }}>
                <SearchField
                  value={treeQuery}
                  onSearch={setTreeQuery}
                  debounceMs={0}
                  placeholder="Filter tree…"
                />
                <TreeView
                  label="Workspace explorer"
                  nodes={TREE_DATA}
                  defaultExpandedIds={["workspace", "agents"]}
                  selectedIds={treeSelected}
                  onSelectedIdsChange={setTreeSelected}
                  query={treeQuery}
                />
              </div>
              <Accordion defaultValue={["sec-1"]}>
                <AccordionItem value="sec-1">
                  <AccordionTrigger meta="L2 Core">Token contract</AccordionTrigger>
                  <AccordionPanel>Semantic CSS custom properties wrapped in CSS @layer.</AccordionPanel>
                </AccordionItem>
                <AccordionItem value="sec-2">
                  <AccordionTrigger meta="L3 Workbench">Canvas & Docks</AccordionTrigger>
                  <AccordionPanel>Pan/zoom canvas viewport composed with ArtifactCanvasDock.</AccordionPanel>
                </AccordionItem>
              </Accordion>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {visibleIds.has("split-grid") ? (
        <Card>
          <CardHeader>
            <h2>ResizableSplitPane & Virtualized DataGrid</h2>
          </CardHeader>
          <CardBody>
            <ResizableSplitPane
              defaultRatio={35}
              minRatio={25}
              maxRatio={70}
              style={{ minBlockSize: "14rem", border: "1px solid var(--ui-color-border)", borderRadius: "var(--ui-radius-surface)" }}
              start={<div style={{ padding: 12 }}>Resizable start pane ({gridSelected.size} selected)</div>}
              end={
                <div style={{ padding: 12 }}>
                  <DataGrid
                    rows={GRID_ROWS}
                    rowKey={(r) => r.id}
                    columns={[
                      { key: "name", header: "Execution", cell: (r) => r.name, sortValue: (r) => r.name, hideable: false },
                      { key: "region", header: "Region", cell: (r) => r.region, sortValue: (r) => r.region },
                      {
                        key: "status",
                        header: "Status",
                        cell: (r) => <StatusPill tone={r.status === "warning" ? "warning" : "success"}>{r.status}</StatusPill>,
                      },
                    ]}
                    filter={(row, q) => row.name.toLowerCase().includes(q.toLowerCase())}
                    selectedKeys={gridSelected}
                    onSelectedKeysChange={setGridSelected}
                    hiddenColumns={gridHiddenCols}
                    onHiddenColumnsChange={setGridHiddenCols}
                    virtualize={{ rowHeight: 38, maxHeight: 200, overscan: 3 }}
                    labels={{
                      searchPlaceholder: "Filter executions…",
                      previous: "Prev",
                      next: "Next",
                      formatRange: ({ total }) => `${total} runs`,
                    }}
                    renderEmpty={() => "No runs"}
                    renderLoading={() => <tbody />}
                    state={{
                      q: gridQuery,
                      sort: gridSort,
                      dir: gridDir,
                      page: 1,
                      setQ: setGridQuery,
                      setPage: () => {},
                      setSort: (key) => {
                        if (key === gridSort) setGridDir((d) => (d === "asc" ? "desc" : "asc"));
                        else {
                          setGridSort(key);
                          setGridDir("asc");
                        }
                      },
                    }}
                  />
                </div>
              }
            />
          </CardBody>
        </Card>
      ) : null}

      {visibleIds.has("canvas") ? (
        <Card>
          <CardHeader>
            <h2>CanvasViewport (L3 Workbench)</h2>
          </CardHeader>
          <CardBody>
            <CanvasViewport
              grid="dots"
              contentBounds={{ x: 0, y: 0, width: 320, height: 140 }}
              style={{ blockSize: "16rem" }}
            >
              <div style={{ padding: 24, display: "flex", gap: 16 }}>
                <Card style={{ inlineSize: "10rem" }}><CardBody>Trigger Node</CardBody></Card>
                <Card style={{ inlineSize: "10rem" }}><CardBody>Policy Gate</CardBody></Card>
              </div>
            </CanvasViewport>
          </CardBody>
        </Card>
      ) : null}
    </main>
  );
}
