import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { workedCase } from "../src/lib/worked-case.ts";

test("the worked example still matches what the app does", () => {
  const c = workedCase();
  assert.deepEqual([c.attack.check.verdict, c.rumour.check.verdict, c.attack.compared.best?.id], ["Supported", "Contradicted", "outsider"]);
  assert.ok(c.held.held && c.offeredUnchecked); // The check is what stops the bad response.
  assert.deepEqual(c.decisions.map((d) => d.action.id).sort(), c.attack.incident.actions.map((a) => a.id).sort());
  for (const x of [c.attack, c.rumour]) {
    // If this fails, the prompt changed: ask the AI again and save the new answer.
    assert.equal(createHash("sha256").update(x.prompt).digest("hex"), x.promptSha256);
    assert.ok(x.log && x.onClaim.length);
    assert.deepEqual(x.checked.filter((f) => f.rejected), []);
  }
});
