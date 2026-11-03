import {expect,test} from "@playwright/test";
import {fileURLToPath} from "node:url";
import {AxeBuilder} from "@axe-core/playwright";

for (const direction of ["ltr","rtl"] as const) test(`generated tasks are named read-only native states (${direction})`,async({page})=>{
  // DT-BROWSER-TASK: sanitized rich/nested task content x LTR/RTL -> exact
  // native state/name, no live control, no label violation. The fixture calls
  // the public renderer, never copies its resulting checkbox DOM.
  await page.goto("/chat");
  await page.evaluate(async ({dir,moduleURL})=>{
    document.documentElement.dir=dir;
    const {renderSafeMarkdown}=await import(moduleURL);
    const section=document.createElement("section");section.id="task-status-proof";
    section.tabIndex=0;section.setAttribute("aria-label","Generated task output");
    section.innerHTML=renderSafeMarkdown('- [ ] Confirm **delivery**\n  - [x] Read `notes`');
    document.body.append(section);
  },{dir:direction,moduleURL:"/@fs"+fileURLToPath(new URL("../../src/chat/markdown.tsx",import.meta.url)).replaceAll("\\","/")});
  const proof=page.locator("#task-status-proof");
  await expect(proof.getByRole("checkbox",{name:"Confirm delivery",exact:true})).toBeDisabled();
  await expect(proof.getByRole("checkbox",{name:"Confirm delivery",exact:true})).not.toBeChecked();
  await expect(proof.getByRole("checkbox",{name:"Read notes",exact:true})).toBeChecked();
  await expect(proof.getByRole("checkbox",{name:"Read notes",exact:true})).toBeDisabled();
  const result=await new AxeBuilder({page}).include("#task-status-proof").withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  expect(result.violations).toEqual([]);
});
