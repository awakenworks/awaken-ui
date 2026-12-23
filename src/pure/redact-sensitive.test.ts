import { describe, expect, it } from "vitest";
import { isSensitiveKey, redactSensitive } from "./redact-sensitive.js";

describe("presentation redaction", () => {
  it("uses one key rule for nested JSON and preserves original invocation bytes", () => {
    // Causes: key spelling (camel/acronym/header/snake), container (root/array),
    // value shape, and metadata names. R1 secret-bearing key -> whole value
    // masked; R2 ordinary ids/counts -> exact; R3 every branch -> no mutation.
    for (const key of ["accessToken", "refresh_token", "X-API-Key", "APIKey", "clientSecret",
      "privateKey", "secret_value", "accessTokenValue", "AuthorizationHeader", "apiKeyValue", "Authorization", "Proxy-Authorization", "Set-Cookie", "credentials"]) {
      const input = { nested: [{ [key]: { synthetic: "canary" }, credential_id: "ref", token_count: 3 }] };
      const before = JSON.stringify(input);
      expect(isSensitiveKey(key)).toBe(true);
      expect(redactSensitive(input, { replacement: "hidden" })).toEqual({ nested: [{
        [key]: "hidden", credential_id: "ref", token_count: 3,
      }] });
      expect(JSON.stringify(input)).toBe(before);
    }
    for (const key of ["credentialId", "key_id", "input_tokens", "maxTokens", "secret_present", "tokenCount"]) {
      expect(isSensitiveKey(key)).toBe(false);
    }
  });

  it("redacts exact declared paths and URL credentials while retaining unrelated data", () => {
    // R4 schema-supplied sensitive path -> masked even with an ordinary name;
    // R5 URL userinfo/secret query -> masked, non-secret query retained;
    // R6 malformed/ordinary URL and unrelated strings -> exact, no guessing.
    const input = { rows: [{ value: "private", amount: 9 }],
      url: "https://person:password@example.test/path?accessToken=canary&sort=asc" };
    const out = redactSensitive(input, { sensitivePaths: [["rows", 0, "value"]] }) as typeof input;
    expect(out.rows[0]).toEqual({ value: "[redacted]", amount: 9 });
    expect(out.url).not.toContain("person"); expect(out.url).not.toContain("password");
    expect(out.url).not.toContain("canary"); expect(out.url).toContain("sort=asc");
    for (const text of ["ordinary text", "https://example.test/path?sort=asc", "https://["]) {
      expect(redactSensitive(text)).toBe(text);
    }
  });

  it("handles cycles, shared values and prototype-looking keys as data", () => {
    // R7 actual cycle/depth limit -> closed presentation; R8 shared non-cyclic
    // object -> both copies preserved; R9 __proto__ stays an own data property.
    const cycle: Record<string, unknown> = {}; cycle.self = cycle;
    expect(redactSensitive(cycle)).toEqual({ self: "[redacted]" });
    const shared = { label: "same", token: "canary" };
    expect(redactSensitive([shared, shared])).toEqual([
      { label: "same", token: "[redacted]" }, { label: "same", token: "[redacted]" },
    ]);
    const out = redactSensitive(JSON.parse('{"__proto__":{"label":"data"}}')) as object;
    expect(Object.hasOwn(out, "__proto__")).toBe(true);
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
    let deep: unknown = "leaf"; for (let index = 0; index < 80; index++) deep = [deep];
    expect(JSON.stringify(redactSensitive(deep))).toContain("[redacted]");
  });
});
