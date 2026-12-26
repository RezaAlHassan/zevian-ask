# Zevian Ask

A small working version of the Ask feature from Zevian. A manager connects the team's tools, asks a question about the team's work, and gets an answer linked to the call, email or meeting behind it. There are no reports to write and no scores.

This is a standalone rebuild for showcase. It shares no code, database or customer data with the Zevian product. Every person, company and number in `public/data/activity.json` is invented. The HubSpot, Gmail and Google Calendar connections are samples: no real account is linked, and nothing is fetched from those services.

## How it works

1. **Tools.** The data has the shape a nightly sync would save: daily call figures, and short records with their source. A tool that is turned off is never searched or counted.
2. **Scope.** The chosen people and dates are a hard filter. Names and dates in the question can narrow it further.
3. **Figures.** Questions about calls closed, close rate and call backs are counted in code from the daily figures. A question that also names a topic goes to the search, so the topic is never ignored.
4. **Targets (optional).** Everything else works without one. Type a target as a sentence, such as "Each rep should close 75 calls a week". It is saved in the visitor's browser and compared in code.
5. **Coverage check.** The question continues when the records cover at least 72% of its topic words, or when two topic words share a record. Otherwise it is declined.
6. **Search.** Keyword search (BM25) and word vector search run together. Their rankings are combined and weak matches are cut.
7. **Answer.** On Cloudflare, a model writes an answer from the retrieved records and must cite them. An answer with a missing or invented source is discarded. Without a model, the page quotes the best records word for word.

Each answer shows these steps above it. Open the ranking below an answer to see how its matches ranked. The search itself takes a few milliseconds; the steps are revealed slowly so they can be read.

The prompt bar holds the controls: **+** adds a person, the week menu sets the period, and the reading level sets how many records are read (3, 6 or 10). Type `/` for ready questions.

## Profiles

Open a person in Activity, or ask "What are Priya's strengths?". A profile has a short summary and up to three strengths. The hosted model proposes them at `/api/profile?person=<id>`. The model then reads every record again to test each claim, and records that speak against a strength can remove it. Code in `src/rag/profile.js` keeps only strengths with at least 2 real records from that person, counts the records and weeks, and refuses scores and unknown numbers. Without a model, the page shows the sample profiles written in `public/data/profiles.json`.

## Monday digest

The Digest page shows the email a manager would get each Monday: what changed, who needs attention and what is stuck. `src/rag/digest.js` counts the figures and picks people by fixed rules. The topics are sample text in `public/data/digest.json`, and each one needs 2 records with 1 from that week. No email is sent.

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

Written answers use Cloudflare Workers AI through the `AI` binding, so there is no key to add. `src/worker.js` tries Gemma 4 26B first, then GLM 4.7 Flash.

Cloudflare includes [10,000 free units a day](https://developers.cloudflare.com/workers-ai/platform/pricing/). On the Free plan requests stop when they run out, and the page shows quoted answers until the reset at 00:00 UTC. On the Paid plan extra use is billed. Written answers are limited to about 10 questions per minute for each visitor, counted per location.

## Known limits

The word vectors compare single words, so an unusual phrase can be declined or matched loosely. The test questions were also used to tune the search, so passing them is a regression check and not an accuracy figure. The sample holds 62 records and six weeks of daily figures.

## Files

`src/rag` holds the search and answer code, shared by the browser and the server. `src/app` holds the screens. `src/reactbits` holds the interface components. `src/worker.js` calls the model. `scripts/activity.source.mjs` holds the sample activity; run `node scripts/build-data.mjs` after editing them.

Word vectors: [wink-embeddings-sg-100d](https://github.com/winkjs/wink-embeddings-sg-100d) (MIT), cut to about 14,000 words and 8 bits. Interface components: [React Bits](https://reactbits.dev) by David Haz (MIT with Commons Clause, see `src/reactbits/LICENSE.md`). `PromptBar` has small changes for this app. Tool logos belong to HubSpot and Google and only name the connected tools. Font: Geist (SIL Open Font License).
