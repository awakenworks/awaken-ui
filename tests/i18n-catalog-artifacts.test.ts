import { describe, expect, it } from "vitest";
import { inspectTranslationCatalog } from "../src/i18n/core.js";

describe("inspectTranslationCatalog — enhanced MT artifact detection", () => {
  it("catches locale-name leakage tags absent from source", () => {
    for (const leaked of [
      "保存更改 (中文(简体) ).",
      "打开设置 (中文) , (简体).",
      "查看文档 (简体中文)",
      "設定を開く (日本語)",
      "設定（繁體中文）",
      "保存更改 (韩语)",
      "保存更改（韩语）",
      "변경 사항 저장 (한국어)",
    ]) {
      expect(
        inspectTranslationCatalog(
          { key: "Save changes." },
          { main: { key: leaked } },
        ),
        leaked,
      ).toContainEqual({
        code: "translation_artifact",
        key: "key",
        part: "main",
      });
    }
  });

  it("catches known corrupted MT unit artifacts like 毫秒(千米)", () => {
    for (const corrupted of ["延迟 12 毫秒(千米)", "延迟 12 毫秒（千米）"]) {
      expect(
        inspectTranslationCatalog(
          { latency: "Latency 12 ms" },
          { metrics: { latency: corrupted } },
        ),
        corrupted,
      ).toContainEqual({
        code: "translation_artifact",
        key: "latency",
        part: "metrics",
      });
    }
  });

  it("catches 3x consecutive identical multi-character word stuttering across scripts", () => {
    for (const stutter of [
      "وكمياتهم وكمياتهم وكمياتهم",
      "Request timeout timeout timeout occurred",
      "系统 错误码 错误码 错误码 异常",
    ]) {
      expect(
        inspectTranslationCatalog(
          { msg: "Request failed." },
          { errors: { msg: stutter } },
        ),
        stutter,
      ).toContainEqual({
        code: "translation_artifact",
        key: "msg",
        part: "errors",
      });
    }
  });

  it("catches NMT replacement glyph ⁇ and ASS subtitle tag leaks like {\\fn黑体} when absent from source", () => {
    for (const leaked of [
      "无法解析此段落 ⁇ 请重试",
      "{\\fn黑体}欢迎使用控制台",
      "标题 {\\fnArial} 文本",
    ]) {
      expect(
        inspectTranslationCatalog(
          { key: "Welcome to console" },
          { main: { key: leaked } },
        ),
        leaked,
      ).toContainEqual({
        code: "translation_artifact",
        key: "key",
        part: "main",
      });
    }
  });

  it("avoids false positives on 2x word repetition, short words, source-present tags, and normal code/placeholders", () => {
    const source = {
      doubleWord: "It is very very fast.",
      shortRepeat: "ha ha ha",
      declaredLocale: "Select (简体中文) dictionary",
      declaredKoreanLocale: "Select (韩语) dictionary",
      declaredReplacementGlyph: "Unknown token glyph: ⁇",
      declaredAssTag: "ASS override example: {\\fn黑体}",
      normalParen: "Configuration (optional)",
      codeAndPlaceholder: "Run `retry` in {ms} ms for `api_client`.",
      declaredStutter: "Echo ping ping ping",
    };
    const parts = {
      app: {
        doubleWord: "That that is very very clear.",
        shortRepeat: "ha ha ha",
        declaredLocale: "选择 (简体中文) 词典",
        declaredKoreanLocale: "选择 (韩语) 词典",
        declaredReplacementGlyph: "未知字符标记：⁇",
        declaredAssTag: "ASS 字体覆盖示例：{\\fn黑体}",
        normalParen: "配置 (可选)",
        codeAndPlaceholder: "在 {ms} 毫秒内为 `api_client` 运行 `retry`。",
        declaredStutter: "回显 ping ping ping",
      },
    };
    expect(inspectTranslationCatalog(source, parts)).toEqual([]);
  });
});
