import DOMPurify from "dompurify";
import { Renderer, marked } from "marked";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { cx } from "../internal/cx.js";

const MARKDOWN_HINT = /[`*_#>|~\n]|\]\(|https?:\/\//;
const SAFE_URI = /^(?:(?:https?|mailto):|#|\/(?!\/)|[?.]|(?:\.{1,2}\/)|[A-Za-z0-9._~!$&'()*+,;=@%-]+(?:[/?#]|$))/i;
const TAGS = ["a", "b", "blockquote", "br", "code", "del", "div", "em", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "img", "input", "li", "ol", "p", "pre", "s", "span", "strong", "table", "tbody", "td", "th", "thead", "tr", "ul"];
const ATTRS = ["alt", "aria-label", "checked", "disabled", "class", "colspan", "href", "rowspan", "src", "title", "type"];

export function hasMarkdown(text: string): boolean {
  return MARKDOWN_HINT.test(text);
}

function escapeAttribute(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("\"", "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function safeHref(href: string): string | null {
  const value = href.trim();
  return SAFE_URI.test(value) && !/^javascript:/i.test(value) ? value : null;
}

export function renderSafeMarkdown(markdown: string): string {
  const renderer = new Renderer();
  renderer.html = () => "";
  renderer.link = function renderLink({ href, title, tokens }) {
    const label = this.parser.parseInline(tokens);
    const safe = safeHref(href);
    if (!safe) return label;
    const titleAttr = title ? ` title="${escapeAttribute(title)}"` : "";
    return `<a href="${escapeAttribute(safe)}"${titleAttr}>${label}</a>`;
  };
  renderer.image = ({ href, title, text }) => {
    const safe = safeHref(href);
    if (!safe || /^mailto:/i.test(safe)) return "";
    const titleAttr = title ? ` title="${escapeAttribute(title)}"` : "";
    return `<img src="${escapeAttribute(safe)}" alt="${escapeAttribute(text)}"${titleAttr}>`;
  };
  const html = marked.parse(markdown, { async: false, gfm: true, renderer });
  const fragment = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: TAGS,
    ALLOWED_ATTR: ATTRS,
    ALLOWED_URI_REGEXP: SAFE_URI,
    ALLOW_DATA_ATTR: false,
    FORBID_ATTR: ["onerror", "onload", "onclick", "style", "target"],
    FORBID_TAGS: ["button", "form", "iframe", "object", "script", "style", "svg"],
    RETURN_DOM_FRAGMENT: true,
  });
  // These are read-only Markdown states, never task mutation controls. Derive
  // names from the already sanitized item's own text, excluding nested tasks.
  for (const checkbox of fragment.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
    const item = checkbox.closest("li")?.cloneNode(true) as HTMLElement | undefined;
    item?.querySelectorAll("input, ul, ol").forEach((node) => {
      node.remove();
    });
    const label = item?.textContent?.replace(/\s+/g, " ").trim();
    if (!label) { checkbox.remove(); continue; }
    checkbox.disabled = true;
    checkbox.setAttribute("aria-label", label);
  }
  const container = fragment.ownerDocument.createElement("div");
  container.append(fragment);
  return container.innerHTML;
}

export type ChatMarkdownProps = {
  readonly body: string;
  readonly copyCodeLabel: string;
  readonly copiedCodeLabel: string;
  readonly copyFailedLabel: string;
  readonly className?: string;
  /**
   * Product-rendered HTML that has already passed the product's sanitizer.
   * This exists for domain link resolvers and diagram placeholders; when
   * omitted, the shared safe Markdown renderer is authoritative.
   */
  readonly sanitizedHtml?: string | null;
  /** Optional product ref for post-render enhancements such as Mermaid. */
  readonly rootRef?: RefObject<HTMLDivElement | null>;
};

export function ChatMarkdown({
  body,
  copyCodeLabel,
  copiedCodeLabel,
  copyFailedLabel,
  className,
  sanitizedHtml,
  rootRef,
}: ChatMarkdownProps) {
  const rich = hasMarkdown(body);
  const defaultHtml = useMemo(() => rich ? renderSafeMarkdown(body) : null, [body, rich]);
  const html = sanitizedHtml === undefined ? defaultHtml : sanitizedHtml;
  // React owns the HTML snapshot; enhancements own only their lifetime. Keep
  // identical snapshots stable so a parent render cannot erase those controls.
  const innerHtml = useMemo(() => ({ __html: html ?? "" }), [html]);
  const internalRootRef = useRef<HTMLDivElement>(null);
  const resolvedRootRef = rootRef ?? internalRootRef;
  useEffect(() => {
    const root = resolvedRootRef.current;
    if (!root) return;
    const cleanups = Array.from(root.querySelectorAll("pre")).map((pre) =>
      attachCodeCopy(pre as HTMLPreElement, { copyCodeLabel, copiedCodeLabel, copyFailedLabel }),
    );
    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [copyCodeLabel, copiedCodeLabel, copyFailedLabel, html, resolvedRootRef]);
  const classes = cx("ui-chat-markdown", className);
  if (!html) return <div ref={resolvedRootRef} className={classes}><p>{body}</p></div>;
  return <div ref={resolvedRootRef} className={classes} dangerouslySetInnerHTML={innerHtml} />;
}

function attachCodeCopy(
  pre: HTMLPreElement,
  labels: Pick<ChatMarkdownProps, "copyCodeLabel" | "copiedCodeLabel" | "copyFailedLabel">,
): () => void {
  const parent = pre.parentElement;
  if (!parent || parent.classList.contains("ui-chat-code")) return () => undefined;
  const wrapper = pre.ownerDocument.createElement("div");
  wrapper.className = "ui-chat-code";
  parent.insertBefore(wrapper, pre);
  wrapper.appendChild(pre);
  const button = pre.ownerDocument.createElement("button");
  button.type = "button";
  button.className = "ui-chat-code__copy";
  button.textContent = labels.copyCodeLabel;
  button.setAttribute("aria-label", labels.copyCodeLabel);
  wrapper.appendChild(button);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active = true;
  const click = () => {
    const value = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
    const clipboard = globalThis.navigator?.clipboard;
    const result = clipboard
      ? clipboard.writeText(value)
      : Promise.reject(new Error("Clipboard unavailable"));
    void result.then(
      () => {
        if (!active) return;
        button.textContent = labels.copiedCodeLabel;
        button.classList.add("is-copied");
      },
      () => {
        if (!active) return;
        button.textContent = labels.copyFailedLabel;
        button.classList.remove("is-copied");
      },
    ).finally(() => {
      if (!active) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        button.textContent = labels.copyCodeLabel;
        button.classList.remove("is-copied");
      }, 1500);
    });
  };
  button.addEventListener("click", click);
  return () => {
    active = false;
    if (timer) clearTimeout(timer);
    button.removeEventListener("click", click);
    // Undo our own DOM change for Strict Mode and label/ref replacement.
    // Detached old HTML is harmless; never reinsert it into the live root.
    wrapper.replaceWith(pre);
  };
}
