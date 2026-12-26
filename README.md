# Zevian Ask

A small working version of the Ask feature from Zevian. A manager picks people and dates, asks a question about weekly reports, and gets an answer linked to its sources.

This is a standalone rebuild for showcase. It shares no code, database or customer data with the Zevian product. Every person, company and number in `public/data/reports.json` is invented.

## How it works

1. **Scope.** The chosen people and dates are a hard filter. Names and dates in the question can narrow it further.
2. **Numbers.** Questions about scores and trends are calculated from the data with fixed rules.
3. **Targets (optional).** Everything else works without one. Type a target as a sentence, such as "Each rep should close 75 calls a week". It is saved in the visitor's browser. Fixed rules read the figures from the report text and compare them. Calls, call backs and scores are supported, and a missing figure is shown as missing.
4. **Coverage check.** The question continues when the reports cover at least 72% of its topic words, or when two topic words share a section. Otherwise it is declined.
5. **Search.** Keyword search (BM25) and word vector search run together. Their rankings are combined and weak matches are cut.
6. **Answer.** On Cloudflare, a model writes an answer from the retrieved sections and must cite them. An answer with a missing or invented source is discarded. Without a model, the page quotes the best sections word for word.

Each answer shows these steps above it. Open the ranking below an answer to see how its matches scored. The search itself takes a few milliseconds; the steps are revealed slowly so they can be read.

The prompt bar holds the controls: **+** adds a person, the week menu sets the period, and the reading level sets how many sections are read (3, 6 or 10). Type `/` for ready questions.

## Run it

```sh
npm install
npm run dev     # quotes only
npm test        # search, refusals, scope, numbers and server checks
npx wrangler dev # the full Cloudflare version
```

Node 22.19 or newer is needed.

## Host it on Cloudflare

In the Cloudflare dashboard, create a Worker by importing this repository. Leave the build command empty and keep the deploy command `npx wrangler deploy`. `wrangler.jsonc` holds the settings and runs the build.

Written answers use Cloudflare Workers AI through the `AI` binding, so there is no key to add. `src/worker.js` tries GLM 4.7 Flash first, then Gemma 4 26B.

Cloudflare includes [10,000 free units a day](https://developers.cloudflare.com/workers-ai/platform/pricing/). On the Free plan requests stop when they run out, and the page shows quoted answers until the reset at 00:00 UTC. On the Paid plan extra use is billed. Written answers are limited to about 10 questions per minute for each visitor, counted per location.

## Known limits

The word vectors compare single words, so an unusual phrase can be declined or matched loosely. The test questions were also used to tune the search, so passing them is a regression check and not an accuracy figure. The data covers 35 short reports.

## Files

`src/rag` holds the search and answer code, shared by the browser and the server. `src/app` holds the screens. `src/reactbits` holds the interface components. `src/worker.js` calls the model. `scripts/reports.source.mjs` holds the sample reports; run `node scripts/build-data.mjs` after editing them.

Word vectors: [wink-embeddings-sg-100d](https://github.com/winkjs/wink-embeddings-sg-100d) (MIT), cut to about 14,000 words and 8 bits. Interface components: [React Bits](https://reactbits.dev) by David Haz (MIT with Commons Clause, see `src/reactbits/LICENSE.md`). `PromptBar` has small changes for this app. Font: Geist (SIL Open Font License).
