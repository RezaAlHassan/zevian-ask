# Zevian Ask

A small working version of the Ask feature from Zevian. A manager picks people and dates, asks a question about weekly reports, and gets an answer linked to its sources.

This is a standalone rebuild for showcase. It shares no code, database or customer data with the Zevian product. Every person, company and number in `public/data/reports.json` is invented.

## How it works

1. **Scope.** The chosen people and dates are a hard filter. Names and dates in the question can narrow it further.
2. **Numbers.** Questions about scores and trends are calculated from the data with fixed rules.
3. **Coverage check.** The question continues when the reports cover at least 72% of its topic words, or when two topic words share a section. Otherwise it is declined.
4. **Search.** Keyword search (BM25) and word vector search run together. Their rankings are combined and weak matches are cut.
5. **Answer.** With a Gemini key, the model writes an answer from the retrieved sections and must cite them. An answer with a missing or invented source is discarded. Without a key, the page quotes the best sections word for word.

The panel beside each answer shows these steps for that question.

## Run it

```sh
npm start   # http://localhost:8080, quotes only
npm test    # search, refusals, scope, numbers and server checks
```

There is no build step and there are no packages to install. Node 22 or newer is needed for the tests.

## Host it on Cloudflare

In the Cloudflare dashboard, create a Worker by importing this repository. Leave the build command empty and keep the deploy command `npx wrangler deploy`. `wrangler.jsonc` holds the settings. The site works at once with quoted answers.

For written answers, open the Worker's settings and add:

| Name | Type | Value |
| --- | --- | --- |
| `GEMINI_API_KEY` | Secret | A key made for this demo only, with a spending limit |
| `GEMINI_MODEL` | Secret, optional | Default: `gemini-3.5-flash-lite` |

The key stays on the server. The written answers are limited to about 10 questions per minute for each visitor. Cloudflare counts this per location, so the spending limit on the key is the real cap.

## Known limits

The word vectors compare single words, so an unusual phrase can be declined or matched loosely. The test questions were also used to tune the search, so passing them is a regression check and not an accuracy figure. The data covers 35 short reports.

## Files

`public/rag` holds the search and answer code, shared by the browser and the server. `src/worker.js` calls the model. `scripts/reports.source.mjs` holds the sample reports; run `node scripts/build-data.mjs` after editing them.

Word vectors: [wink-embeddings-sg-100d](https://github.com/winkjs/wink-embeddings-sg-100d) (MIT), cut to about 14,000 words and 8 bits. Font: Outfit (SIL Open Font License).
