import http from "node:http";
import https from "node:https";
import { extractFromHtml } from "@extractus/article-extractor";
import { useAgent as agentFor } from "request-filtering-agent";
import { readDate } from "./import.ts";
import { asReport, readPdf } from "./read-file.ts";

// Reads one public web page for the user. request-filtering-agent checks the address the
// request really connects to, so a link cannot reach private networks, even by redirect.

const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 4;
const TIMEOUT = 8_000;

/** An error whose message is safe to show to the user. */
export class LinkError extends Error {}

type Page = { url: URL; type: string; body: Buffer };

function get(url: URL, signal: AbortSignal): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const request = client.get(url, { agent: agentFor(url.href), signal, headers: { "user-agent": "Mozilla/5.0 (compatible; report-reader)", accept: "text/html,application/pdf,text/plain,*/*;q=0.5", "accept-encoding": "identity" } }, (response) => {
      const status = response.statusCode ?? 0;
      if (status >= 300 && status < 400) { response.destroy(); return resolve({ status, headers: response.headers, body: Buffer.alloc(0) }); }
      const parts: Buffer[] = [];
      let size = 0;
      response.on("data", (part: Buffer) => {
        size += part.length;
        if (size > MAX_BYTES) { response.destroy(); reject(new LinkError("This page is larger than 3 MB.")); } else parts.push(part);
      });
      response.on("end", () => resolve({ status, headers: response.headers, body: Buffer.concat(parts) }));
      response.on("error", reject);
    });
    request.on("error", reject);
  });
}

export async function fetchPage(link: string): Promise<Page> {
  const signal = AbortSignal.timeout(TIMEOUT);
  let url: URL;
  try { url = new URL(link); } catch { throw new LinkError("This is not a web link."); }
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password) throw new LinkError("Use a normal http or https link.");
    let reply;
    try {
      reply = await get(url, signal);
    } catch (error) {
      if (error instanceof LinkError) throw error;
      if (signal.aborted) throw new LinkError("The page took too long to answer.");
      throw new LinkError(/not allowed/i.test(String((error as Error).message)) ? "This link points to a private address, so it was not opened." : "The page could not be reached.");
    }
    const next = reply.headers.location;
    if (reply.status >= 300 && reply.status < 400 && next) { try { url = new URL(next, url); } catch { throw new LinkError("The page sent a broken redirect."); } continue; }
    if (reply.status !== 200) throw new LinkError(`The page answered with an error (${reply.status}). Some sites block tools like this, so copy the text instead.`);
    return { url, type: String(reply.headers["content-type"] ?? "").toLowerCase(), body: reply.body };
  }
  throw new LinkError("The page redirects too many times.");
}

export async function readLink(link: string) {
  const { url, type, body } = await fetchPage(link);
  if (type.includes("pdf")) return readPdf(new Uint8Array(body).buffer as ArrayBuffer, url.pathname.split("/").pop() || url.hostname, url.href);
  const charset = type.match(/charset=["']?([\w-]+)/)?.[1] ?? "utf-8";
  let text: string;
  try { text = new TextDecoder(charset).decode(body); } catch { text = new TextDecoder().decode(body); }
  if (type.includes("text/plain")) return asReport({ title: url.hostname, text, url: url.href });
  if (!type.includes("html")) throw new LinkError("This link is not a web page, PDF or text file.");
  const article = await extractFromHtml(text, url.href, { contentLengthThreshold: 40 });
  const plain = (article?.content ?? "").replace(/<\/(p|div|li|h\d|blockquote)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  if (!plain.trim()) throw new LinkError("No article text was found. Copy the text from the page instead.");
  // The title and date come from the page itself, so they are only what the page claims.
  return asReport({ title: [article?.source || url.hostname, article?.title].filter(Boolean).join(": "), text: plain, url: url.href, published: article?.published ? readDate(article.published) : undefined });
}
