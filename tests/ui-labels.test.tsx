import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  Combobox,
  ConfirmCard,
  CopyButton,
  Dialog,
  EventReplayScrubber,
  GlassBoxPipelineRail,
  JsonInspector,
  SearchField,
  StructuredDiff,
  UiLabelsProvider,
  useUiLabels,
} from "../src/index.js";

const ZH_LABELS = {
  close: "关闭",
  cancel: "取消",
  confirm: "确认提交",
  submit: "提交",
  search: "搜索",
  clearSearch: "清空搜索",
  clear: "清除",
  copy: "复制内容",
  copied: "已复制",
  loading: "加载中…",
  empty: "暂无差异",
  noMatches: "无匹配结果",
  details: "展开详情",
  collapse: "收起",
  retry: "重试请求",
  previous: "上一步",
  next: "下一步",
  play: "播放",
  pause: "暂停",
  reset: "重置",
  readOnly: "只读模式",
  selectPlaceholder: "请选择…",
} as const;

describe("UiLabelsProvider", () => {
  it("preserves built-in English fallbacks when no provider is mounted", () => {
    render(
      <div>
        <SearchField value="abc" onSearch={() => {}} />
        <JsonInspector value={{ a: 1 }} />
        <StructuredDiff before={{ a: 1 }} after={{ a: 1 }} />
        <ConfirmCard
          state="preview"
          headline="Apply policy"
          summary="Review changes"
          onConfirm={() => {}}
          onCancel={() => {}}
        />
        <EventReplayScrubber
          steps={[{ id: "s1", label: "Init" }, { id: "s2", label: "Done" }]}
        />
        <GlassBoxPipelineRail
          stages={[{ id: "p1", title: "Parse", state: "done" }]}
        />
      </div>,
    );

    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
    expect(screen.getByText("No differences")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm and apply" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous step" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next step" })).toBeInTheDocument();
    expect(screen.getByText("Read-only")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Details" })).toBeInTheDocument();

    render(
      <Dialog open onOpenChange={() => {}} title="English dialog">
        Body
      </Dialog>,
    );
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("localizes Combobox, SearchField, JsonInspector, StructuredDiff, ConfirmCard, EventReplayScrubber, GlassBoxPipelineRail, and Dialog without per-component labels", async () => {
    const user = userEvent.setup();
    render(
      <UiLabelsProvider labels={ZH_LABELS}>
        <Combobox
          label="区域"
          options={[{ value: "cn", label: "北京" }]}
          value="cn"
          clearable
          onValueChange={() => {}}
        />
        <SearchField value="查询" onSearch={() => {}} />
        <CopyButton value="hello" />
        <JsonInspector value={{ ok: true }} />
        <StructuredDiff before={{ k: 1 }} after={{ k: 1 }} />
        <ConfirmCard
          state="preview"
          headline="应用策略"
          summary="请复核变更"
          onConfirm={() => {}}
          onCancel={() => {}}
        />
        <EventReplayScrubber
          steps={[{ id: "s1", label: "步骤一" }, { id: "s2", label: "步骤二" }]}
        />
        <GlassBoxPipelineRail
          stages={[{ id: "p1", title: "解析", state: "done" }]}
        />
      </UiLabelsProvider>,
    );

    expect(screen.getByRole("combobox", { name: "区域" })).toHaveAttribute("placeholder", "请选择…");
    expect(screen.getByRole("button", { name: "清除" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "搜索" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "清空搜索" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "复制内容" })).toHaveLength(2);
    expect(screen.getByText("暂无差异")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "确认提交" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "取消" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "上一步" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "下一步" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "播放" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重置" })).toBeInTheDocument();
    expect(screen.getByText("只读模式")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "展开详情" })).toHaveLength(2);

    // Expanding pipeline rail switches to localized collapse label
    const railToggle = screen.getAllByRole("button", { name: "展开详情" })[1]!;
    await user.click(railToggle);
    expect(screen.getByRole("button", { name: "收起" })).toBeInTheDocument();

    render(
      <UiLabelsProvider labels={ZH_LABELS}>
        <Dialog open onOpenChange={() => {}} title="策略窗口">
          正文
        </Dialog>
      </UiLabelsProvider>,
    );
    expect(screen.getByRole("button", { name: "关闭" })).toBeInTheDocument();
  });

  it("merges nested UiLabelsProvider overrides and lets explicit component labels win", () => {
    function LabelsProbe() {
      const labels = useUiLabels();
      return (
        <output data-testid="probe">
          {`${labels.close}|${labels.cancel}|${labels.confirm}`}
        </output>
      );
    }

    render(
      <UiLabelsProvider labels={{ close: "关闭", cancel: "取消", confirm: "确认" }}>
        <UiLabelsProvider labels={{ cancel: "放弃", close: undefined }}>
          <LabelsProbe />
          <ConfirmCard
            state="preview"
            headline="嵌套覆盖"
            summary="校验优先级"
            confirmLabel="立即执行"
            onConfirm={() => {}}
            onCancel={() => {}}
          />
        </UiLabelsProvider>
      </UiLabelsProvider>,
    );

    expect(screen.getByTestId("probe")).toHaveTextContent("关闭|放弃|确认");
    expect(screen.getByRole("button", { name: "立即执行" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "放弃" })).toBeInTheDocument();
  });
});
