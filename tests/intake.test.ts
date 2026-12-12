import assert from "node:assert/strict";
import test from "node:test";
import { sort, sortFile, withSuggestedGrade } from "../src/lib/intake.ts";

const LOG = "2026-12-11T02:45:00Z auth fail user=svc_admin src=203.0.113.9 host=FILE-01";
const file = (name: string, text: string) => ({ name, size: text.length, text: async () => text, arrayBuffer: async () => new TextEncoder().encode(text).buffer as ArrayBuffer });

test("One box tells links, log lines and reports apart", () => {
  assert.deepEqual(sort("https://example.com/a\nhttps://example.com/a\nhttps://example.com/b").links, ["https://example.com/a", "https://example.com/b"]);
  const mixed = sort(`${LOG}\nThe partner says 203.0.113.9 attacked them.\nSee https://example.com/a`);
  assert.deepEqual(mixed.logLines, [LOG]);
  assert.equal(mixed.drafts.length, 1);
  assert.equal(mixed.links.length, 0);
  // A sentence that starts with a date is not a log line.
  assert.equal(sort("2026-12-11 Police confirmed there was no explosion.").drafts.length, 1);
});

test("An article with paragraphs is one report, and labelled parts are several", () => {
  assert.equal(sort("First paragraph.\n\nSecond paragraph.\n\nThird paragraph.").drafts.length, 1);
  assert.equal(sort("First report.\n---\nSecond report.").drafts.length, 2);
  assert.equal(sort("Source: Police\nNo explosion.\n\nSource: Post\nHuge explosion!").drafts.length, 2);
  assert.equal(sort('[{"title":"A","text":"One"},{"title":"B","text":"Two"}]').drafts.length, 2);
});

test("Files are sorted the same way and a bad one is explained", async () => {
  assert.deepEqual((await sortFile(file("server.log", `${LOG}\n`))).logLines, [LOG]);
  assert.match((await sortFile(file("server.log", "nothing useful"))).problems[0], /server\.log: No log lines/);
  assert.equal((await sortFile(file("posts.csv", "title,text\nA,One\nB,Two"))).drafts.length, 2);
  assert.match((await sortFile(file("photo.png", "x"))).problems[0], /photo\.png/);
});

test("Only official websites get a starting grade", () => {
  const draft = { title: "T", text: "x", reliability: "F" as const, credibility: 6 as const };
  const grade = (url?: string) => { const d = withSuggestedGrade({ ...draft, url }); return `${d.reliability}${d.credibility}`; };
  assert.equal(grade("https://www.ncsc.gov.uk/news/a"), "B3");
  for (const url of [undefined, "http://www.ncsc.gov.uk/a", "https://ncsc.gov.uk.example.com/a", "https://notgov.uk/a", "http://["]) assert.equal(grade(url), "F6");
  assert.equal(withSuggestedGrade({ ...draft, reliability: "D", credibility: 4, url: "https://a.gov.uk" }).reliability, "D");
});
