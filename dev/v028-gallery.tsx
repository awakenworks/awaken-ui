import { useRef, useState } from "react";
import {
  Badge,
  Button,
  Combobox,
  FormDrawer,
  JsonInspector,
  SearchField,
  StatusPill,
  Tooltip,
  TooltipProvider,
  UiLabelsProvider,
  type ComboboxOption,
} from "../src/core/index.js";
import familyTheme from "../src/styles/family.css?raw";

const MODEL_OPTIONS: readonly ComboboxOption[] = [
  {
    value: "claude-sonnet",
    label: "Claude Sonnet",
    description: "Balanced reasoning and throughput",
    keywords: ["anthropic", "fast"],
    group: "Reasoning",
  },
  {
    value: "legacy-engine",
    label: "Legacy Engine (deprecated)",
    description: "Disabled option skipped on keyboard navigation",
    group: "Reasoning",
    disabled: true,
  },
  {
    value: "gemini-pro",
    label: "Gemini Pro",
    description: "Long-context multimodal engine",
    keywords: ["google", "multimodal"],
    group: "Reasoning",
  },
  {
    value: "gpt-mini",
    label: "GPT Mini",
    description: "Low-latency utility model",
    keywords: ["openai", "utility"],
    group: "Utility",
  },
];

const REGION_OPTIONS: readonly ComboboxOption[] = [
  { value: "us-east", label: "US East", description: "Virginia cluster", group: "Americas" },
  { value: "eu-central", label: "EU Central", description: "Frankfurt cluster", group: "Europe" },
  { value: "ap-east", label: "AP East", description: "Tokyo cluster", group: "Asia Pacific" },
];

const ZH_OPTIONS: readonly ComboboxOption[] = [
  { value: "bj", label: "北京集群", description: "华北主可用区", group: "中国区" },
  { value: "sh", label: "上海集群", description: "华东容灾区", group: "中国区" },
];

export function V028Gallery() {
  const [standaloneValue, setStandaloneValue] = useState<string | null>("claude-sonnet");
  const [zhValue, setZhValue] = useState<string | null>("bj");
  const [zhQuery, setZhQuery] = useState("策略");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerRegion, setDrawerRegion] = useState<string | null>(null);
  const drawerOpener = useRef<HTMLButtonElement | null>(null);

  return (
    <TooltipProvider delay={0} closeDelay={0}>
      <main className="gallery" style={{ display: "grid", gap: "1.5rem", padding: "1.5rem" }}>
        <style>{familyTheme}</style>

        <header>
          <h1>v0.28 Contract Harness</h1>
          <p>
            Exercises L2 Combobox, UiLabelsProvider global defaults, FormDrawer + Combobox
            z-index stacking, and React 19 ref passthrough on Badge &amp; StatusPill.
          </p>
        </header>

        <section aria-label="Standalone combobox fixture" style={{ display: "grid", gap: "0.75rem", maxWidth: "24rem" }}>
          <h2>Standalone Combobox</h2>
          <Combobox
            label="Primary model"
            description="Search by name, capability, or vendor keyword."
            options={MODEL_OPTIONS}
            value={standaloneValue}
            onValueChange={(nextValue) => setStandaloneValue(nextValue)}
            clearable
          />
          <p>
            Selected model: <output aria-label="Selected standalone model">{standaloneValue ?? "none"}</output>
          </p>
        </section>

        <section aria-label="Chinese UiLabelsProvider fixture" style={{ display: "grid", gap: "0.75rem", maxWidth: "24rem" }}>
          <h2>UiLabelsProvider (Chinese)</h2>
          <UiLabelsProvider
            labels={{
              close: "关闭",
              cancel: "取消",
              submit: "保存",
              search: "搜索策略",
              clearSearch: "清空搜索",
              clear: "清除选项",
              copy: "复制 JSON",
              copied: "已复制",
              details: "查看详情",
              noMatches: "没有匹配的集群",
              selectPlaceholder: "请选择集群…",
            }}
          >
            <Combobox
              label="部署区域"
              options={ZH_OPTIONS}
              value={zhValue}
              onValueChange={(nextValue) => setZhValue(nextValue)}
              clearable
            />
            <SearchField value={zhQuery} onSearch={setZhQuery} />
            <JsonInspector collapsed value={{ cluster: zhValue, query: zhQuery }} />
          </UiLabelsProvider>
        </section>

        <section aria-label="Tooltip ref passthrough fixture" style={{ display: "grid", gap: "0.75rem" }}>
          <h2>Tooltip on Badge &amp; StatusPill</h2>
          <div className="gallery__row">
            <Tooltip content="Early preview feature flag enabled">
              <Badge tone="neutral" tabIndex={0}>Preview badge</Badge>
            </Tooltip>
            <Tooltip content="All regional replicas synchronized">
              <StatusPill tone="success" tabIndex={0}>Synced status</StatusPill>
            </Tooltip>
          </div>
        </section>

        <section aria-label="Combobox inside FormDrawer fixture" style={{ display: "grid", gap: "0.75rem" }}>
          <h2>Combobox inside FormDrawer</h2>
          <div className="gallery__row">
            <Button
              ref={drawerOpener}
              type="button"
              onClick={() => setDrawerOpen(true)}
            >
              Open drawer with combobox
            </Button>
          </div>
          <p>
            Drawer region: <output aria-label="Selected drawer region">{drawerRegion ?? "none"}</output>
          </p>
        </section>

        <FormDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          title="Cluster routing drawer"
          description="Verifies Combobox popup stacks above modal FormDrawer via --ui-z-popover."
          restoreFocusTo={drawerOpener}
          onSubmit={(event) => {
            event.preventDefault();
            setDrawerOpen(false);
          }}
        >
          <Combobox
            label="Target region"
            options={REGION_OPTIONS}
            value={drawerRegion}
            onValueChange={(nextValue) => setDrawerRegion(nextValue)}
            clearable
          />
        </FormDrawer>
      </main>
    </TooltipProvider>
  );
}
