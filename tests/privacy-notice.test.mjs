import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {termsHtml} from "../lib/termsContent.ts";
test("privacy page uses the published notice and is discoverable",()=>{
  const read=p=>readFileSync(new URL("../app/"+p+"page.tsx",import.meta.url),"utf8");
  const start=termsHtml.indexOf('<h2 id="privacy-data-notice">');
  assert.ok(start>=0);
  assert.ok(termsHtml.indexOf("<h2",start+1)>start);
  assert.ok(read("privacy/").includes("termsHtml.slice(start,end)"));
  for(const path of ["","fitness/signup/","manage-subscription/"])
    assert.ok(read(path).includes('href="/privacy"'));
});
