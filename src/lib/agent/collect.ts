import { extractFromXml } from "@extractus/feed-extractor";
import { sampleReports, type Credibility, type Reliability } from "../case.ts";
import { asReport } from "../read-file.ts";
import { fetchPage, LinkError, readLink } from "../read-link.ts";
import type { Agent } from "./types.ts";

// Finds and reads new evidence from public feeds and APIs. Every request goes through
// fetchPage, which blocks private addresses. One broken source never stops a run.

export type Found = { source: string; title: string; text: string; url?: string; published?: string; reliability: Reliability; credibility: Credibility; /** Title of the report this one only repeats. */ repeats?: string };
export type Seen = { key: string; title: string; reliability: Reliability; why: string; found_by: string; problem?: string };
export type Collected = { found: Found[]; seen: Seen[] };
/** What the agent already has, so it looks for something new. */
export type Known = { urls: Set<string>; cves: string[]; sampleCount: number };
export type Collect = (agent: Agent, queries: string[], known: Known) => Promise<Collected>;

type Lead = { title: string; url: string; text: string; published?: string; via: string };

const FEEDS: Record<"cyber" | "facts", { name: string; url: string }[]> = {
  cyber: [
    { name: "NCSC", url: "https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml" },
    { name: "CISA advisories", url: "https://www.cisa.gov/cybersecurity-advisories/all.xml" },
    { name: "BleepingComputer", url: "https://www.bleepingcomputer.com/feed/" },
    { name: "Krebs on Security", url: "https://krebsonsecurity.com/feed/" },
    { name: "BBC Technology", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
  ],
  facts: [{ name: "Full Fact", url: "https://fullfact.org/feed/" }, { name: "Snopes", url: "https://www.snopes.com/feed/" }],
};
const MAX_PAGES = 5;

// Our own starting grades. Anything not listed starts as F, "cannot be judged".
const GRADES: [RegExp, Reliability, string][] = [
  [/(^|\.)(gov\.uk|gov|nhs\.uk|police\.uk|europa\.eu)$/, "A", "Official government or public body"],
  [/(^|\.)(bbc\.co\.uk|bbci\.co\.uk|bbc\.com|reuters\.com|apnews\.com|theguardian\.com|ft\.com)$/, "B", "Established news organisation"],
  [/(^|\.)(fullfact\.org|snopes\.com)$/, "B", "Established fact-checker"],
  [/(^|\.)(krebsonsecurity\.com|bleepingcomputer\.com|therecord\.media|arstechnica\.com|wired\.com|theregister\.com|securityweek\.com|darkreading\.com)$/, "B", "Established security news site"],
  [/(^|\.)wikipedia\.org$/, "C", "Anyone can edit it"],
  [/(^|\.)(reddit\.com|x\.com|twitter\.com|facebook\.com|medium\.com|substack\.com)$/, "E", "Anyone can post without checks"],
];
export function gradeSite(host: string): { reliability: Reliability; why: string } {
  const hit = GRADES.find(([p]) => p.test(host.toLowerCase()));
  return hit ? { reliability: hit[1], why: hit[2] } : { reliability: "F", why: "Nobody has judged this site yet" };
}
/** A single report nobody has confirmed is "possibly true" at best. */
export const CREDIBILITY: Record<Reliability, Credibility> = { A: 2, B: 3, C: 3, D: 4, E: 5, F: 6 };
const siteOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

const STOP = new Set("about after against also been being could does doing from have into more most much only over same some such than that their them then there these they this those through under until very were what when where which while will with would your this month year week today latest recent news report reports safe january february march april may june july august september october november december".split(" "));
/** The words that matter in an objective, used when no AI writes the searches. */
export const keywords = (text: string) => [...new Set(text.toLowerCase().match(/cve-\d{4}-\d+|[\p{L}\p{N}][\p{L}\p{N}-]{2,}/gu) ?? [])].filter((w) => !STOP.has(w) && !/^(19|20)\d\d$/.test(w) && (w.length > 3 || /\d/.test(w) || w === "nhs"));

function relevance(lead: Lead, queries: string[]) {
  const title = lead.title.toLowerCase();
  const body = `${title} ${lead.text.toLowerCase()}`;
  return Math.max(0, ...queries.map((q) => {
    const words = keywords(q);
    const hits = words.filter((w) => body.includes(w.replace(/s$/, ""))).length;
    return words.length ? hits / words.length + words.filter((w) => title.includes(w.replace(/s$/, ""))).length * 0.1 : 0;
  }));
}

const getText = async (url: string) => new TextDecoder().decode((await fetchPage(url)).body);

async function readFeed(url: string, via: string): Promise<Lead[]> {
  const feed = extractFromXml(await getText(url), { descriptionMaxLen: 600 });
  return (feed.entries ?? []).slice(0, 60).flatMap((e) => (e.link && e.title ? [{ title: e.title, url: e.link, text: e.description ?? "", published: e.published, via }] : []));
}

async function searchHackerNews(query: string): Promise<Lead[]> {
  const since = Math.floor(Date.now() / 1000) - 120 * 86_400;
  const data = JSON.parse(await getText(`https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=8&numericFilters=created_at_i>${since}&query=${encodeURIComponent(query)}`)) as { hits: { title?: string; url?: string; created_at?: string }[] };
  return data.hits.flatMap((h) => (h.url && h.title ? [{ title: h.title, url: h.url, text: "", published: h.created_at, via: "Hacker News search" }] : []));
}

async function searchWikipedia(query: string): Promise<Lead[]> {
  const data = JSON.parse(await getText(`https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=${encodeURIComponent(query)}`)) as { query?: { search?: { title: string; snippet: string }[] } };
  return (data.query?.search ?? []).map((s) => ({ title: s.title, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}`, text: s.snippet.replace(/<[^>]+>/g, ""), via: "Wikipedia search" }));
}

async function readWeakness(cve: string): Promise<Found | null> {
  const data = JSON.parse(await getText(`https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${cve}`)) as { vulnerabilities?: { cve: { published: string; descriptions: { lang: string; value: string }[]; cisaExploitAdd?: string; cisaVulnerabilityName?: string } }[] };
  const item = data.vulnerabilities?.[0]?.cve;
  const about = item?.descriptions.find((d) => d.lang === "en")?.value;
  if (!item || !about) return null;
  const used = item.cisaExploitAdd ? ` ${cve} is being exploited in attacks. CISA added it to its list of exploited weaknesses on ${item.cisaExploitAdd}.` : "";
  return { source: "nvd.nist.gov", title: `US vulnerability database: ${cve}`, text: `${about}${used}`, url: `https://nvd.nist.gov/vuln/detail/${cve}`, published: item.published.slice(0, 16), reliability: "A", credibility: 2 };
}

const problemOf = (error: unknown) => (error instanceof LinkError ? error.message : "It could not be read.");

export const collect: Collect = async (agent, queries, known) => {
  const found: Found[] = [];
  const seen = new Map<string, Seen>();
  const note = (s: Seen) => { if (!seen.get(s.key) || s.problem) seen.set(s.key, s); };

  // The made-up case arrives in two parts, so new evidence can be shown changing an answer.
  if (agent.sample) {
    const next = known.sampleCount === 0 ? sampleReports.slice(0, 5) : sampleReports.slice(5);
    for (const r of next) found.push({ source: "Northgate sample case", title: r.title, text: r.text, reliability: r.reliability, credibility: r.credibility, repeats: sampleReports.find((x) => x.id === r.repeats)?.title });
    note({ key: "Northgate sample case", title: "Northgate sample case (made up)", reliability: "F", why: "Made-up data. Each report keeps its own grade", found_by: "Built in" });
  }

  await Promise.all(known.cves.slice(0, 3).map(async (cve) => {
    const base = { key: "nvd.nist.gov", title: "US National Vulnerability Database", reliability: "A" as const, why: "Official government or public body", found_by: "Weakness named in the evidence" };
    try { const item = await readWeakness(cve); if (item) found.push(item); note(base); } catch (error) { note({ ...base, problem: problemOf(error) }); }
  }));
  if (agent.sample) return { found, seen: [...seen.values()] };

  const leads: Lead[] = [];
  const look = async (key: string, title: string, found_by: string, job: () => Promise<Lead[]>) => {
    const { reliability, why } = gradeSite(key);
    try { leads.push(...(await job())); note({ key, title, reliability, why, found_by }); } catch (error) { note({ key, title, reliability, why, found_by, problem: problemOf(error) }); }
  };
  const feeds = [...FEEDS.cyber, ...(agent.challenge === "verify" ? FEEDS.facts : [])];
  await Promise.all([
    ...feeds.map((f) => look(siteOf(f.url), f.name, "Built-in feed", () => readFeed(f.url, f.name))),
    ...queries.slice(0, 3).flatMap((q) => [
      look("hn.algolia.com", "Hacker News search", "Public API", () => searchHackerNews(q)),
      look("en.wikipedia.org", "Wikipedia search", "Public API", () => searchWikipedia(q)),
    ]),
    // A link the person added can be a feed or a single page.
    ...agent.feeds.map((url) => look(siteOf(url), siteOf(url), "Added by a person", async () => {
      const page = await fetchPage(url);
      return /xml|rss|atom/.test(page.type) ? readFeed(url, siteOf(url)) : [{ title: siteOf(url), url, text: agent.objective, via: "Added by a person" }];
    })),
  ]);

  // Read the most relevant new pages, with no more than two from one site.
  const perSite = new Map<string, number>();
  const picked = [...new Map(leads.filter((l) => /^https?:/.test(l.url) && !known.urls.has(l.url)).map((l) => [l.url, l])).values()]
    .map((lead) => ({ lead, score: relevance(lead, queries.length ? queries : [agent.objective]) }))
    .filter((x) => x.score >= 0.4)
    .sort((a, b) => b.score - a.score)
    .filter(({ lead }) => { const n = (perSite.get(siteOf(lead.url)) ?? 0) + 1; perSite.set(siteOf(lead.url), n); return n <= 2; })
    .slice(0, MAX_PAGES);

  await Promise.all(picked.map(async ({ lead }) => {
    const key = siteOf(lead.url);
    const { reliability, why } = gradeSite(key);
    const base = { key, title: key, reliability, why, found_by: lead.via };
    const add = (title: string, text: string, published?: string) => found.push({ source: key, title: title.slice(0, 200), text: text.slice(0, 12_000), url: lead.url, published: published ?? lead.published?.slice(0, 16), reliability, credibility: CREDIBILITY[reliability] });
    try {
      const { drafts } = await readLink(lead.url);
      if (!drafts[0]) throw new LinkError("No text was found.");
      add(lead.title || drafts[0].title, drafts[0].text, drafts[0].published);
      note(base);
    } catch (error) {
      // Some sites block tools. Their own feed summary is still evidence.
      const summary = asReport({ title: lead.title, text: lead.text }).drafts[0];
      if (summary && summary.text.length > 80) add(lead.title, `${lead.title}. ${summary.text}`);
      note({ ...base, problem: problemOf(error) });
    }
  }));
  return { found, seen: [...seen.values()] };
};
