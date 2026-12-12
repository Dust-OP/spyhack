# Stage 2: intelligence collection

25 projects, all read in code. Nothing was run. Our app today takes one report at a time, and `Report` (`src/lib/case.ts`) has no source, link, date or collected time.

## Best approach for our app

Do everything in the browser, plus one server route for links. Paste and file upload are the main path, because judges will use them and they need no network. The closest working example is `assafkip/theia`: a Next.js app where files are read in the browser and only a pasted link goes to the server.

Every route ends in the same record, so later stages do not care where text came from:
`{ id, title, text, source, url?, publishedAt?, collectedAt, method: paste|file|link|feed|log, fileName?, sha256 }`
Keep published time and collected time apart (from `bellingcat/auto-archiver`, `core/metadata.py`). Leave the published time empty when unknown; never fill in today's date.

## Build steps, in order

1. **Record fields.** Add the fields above to `Report`. Hash the text with the browser's `crypto.subtle`. An identical hash means an exact copy. (S)
2. **Bulk paste.** Split on blank lines or `---`, show a table of suggested reports with tick boxes, then save. Screen idea: `MISP/MISP`, `ComplexTypeTool.php :: checkFreeText`. (S)
3. **File drop.** One small reader per type, all returning text:
   - txt, md: `file.text()`. json: accept an array, or `{reports: []}`, and say clearly when neither fits.
   - csv: `mholt/PapaParse`, `Papa.parse` with `header: true`, then let the user pick the text, source, date and link columns. Show `errors`.
   - eml: `postalsys/postal-mime`, `src/postal-mime.ts`. Use from, date, subject and messageId.
   - pdf: `unjs/unpdf`, `src/text.ts :: extractText`, loaded only when a PDF is dropped. Empty text means a scan: say so.
4. **Link import.** One POST route with `runtime = "nodejs"`. Start from `assafkip/theia`, `app/api/fetch-url/route.js`, but replace its fetch:
   - guard: `thegruber/linkpeek`, `src/node.ts :: createPinnedFetch` (no extra packages, connects only to the address it checked);
   - follow at most 3 redirects by hand, checking each one, as in `simplifaisoul/osiris`, `src/lib/ssrf-guard.ts :: safeFetch`;
   - 10 s limit, and stop reading at 5 MB while streaming.
   - clean text: `extractus/article-extractor`, `parseFromHtml.ts` (title, source, published date). Lower its 200-character minimum, and fall back to theia's `stripHtml`.
5. **Log paste.** `gmowses/log-parser`, `LogParser.tsx :: parseLine`. Keep the raw line. Required fields from `google/timesketch`: message, time, and what the time means. (S)
6. **If time is left.** Chat export: `Pustur/whatsapp-chat-parser`. Feed: `extractus/feed-extractor` through the same guarded route.

## Runner-up

If installing linkpeek is a problem, paste osiris `ssrf-guard.ts` into one file. It has no dependencies and checks every redirect, but a hostile DNS server could still change its answer between the check and the request.

## Avoid

- theia's route as it stands: it checks only the first address and then follows redirects, so a public page can send our server to an internal address.
- Live GDELT in the demo. `cyanheads/gdelt-mcp-server` notes one request per five seconds, and a block lasting a minute or more. Use saved results.
- Assuming news sites answer Vercel. `koala73/worldmonitor` (`api/rss-proxy.js`) lists sites that block it, including cisa.gov, who.int and news.un.org. Test each demo link on the deployed site.
- `jina-ai/reader` hosted service for real cases: it sends the analyst's link to a third party.
- ThreatFox and similar feeds today: they need a key.
- Reading large PDFs on the server. Read uploads in the browser.

## Gaps

- No project does paste, csv, eml and pdf import together in the browser. We join four small libraries.
- Scanned PDFs and screenshots need text recognition, which was not researched.
- X, Facebook and TikTok have no dependable no-login reader here. Ask for pasted text plus the link.
- Package sizes, installation and behaviour on Vercel were not tested. Open issues were read only for the main picks.
