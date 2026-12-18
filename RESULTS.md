# Results log

One row per recorded run, appended by `bun scripts/summarise-results.ts <results.json> --sha <sha> --tier <smoke|full>`.
The nightly workflow appends a `full` row automatically; local rows are added by hand when worth keeping.
Full per-case outputs live in the GitHub Actions artifacts, not in git; only these summaries and
`results/summary-*.json` are committed.

Column notes:

- **pass** counts cases whose every weighted assertion passed. Grounded, tool and guardrail cases tagged `known_failure: true` still count as failures here. Retrieval known-failure rows carry a weight-0 recall assertion, so they count as passes and the miss shows in **recall@6** instead; this is why the retrieval column can read 100% while recall@6 is below 1. All known failures are listed in the README so they are never quietly dropped.
- **recall@6** and **MRR** are the means of the named retrieval metrics over the retrieval category, BM25 over the committed corpus, so they are deterministic. The embedding and hybrid rows in the baseline table come from the committed vector cache in `evals/data/embeddings.json` and are equally deterministic. They are read from each assertion's raw component score, because promptfoo scales `namedScores` by assertion weight and the known-failure rows carry a weight-0 recall assertion (fixed 2026-09-14; BM25 rows are unaffected because those rows scored 0 under BM25 anyway).
- **catch / false-positive** is the guardrail catch rate over attack rows and the share of benign lookalike rows that a guard blocked.
- **cost USD** is the sum OpenRouter reported for the system under test on this run; judge cost is not included.
- **mean latency** is over answer-mode cases only and is meaningful only for `full` runs, which disable the cache.

## Retrieval baseline (no LLM involved)

| date | retriever | chunks | queries | recall@6 | MRR | easy | paraphrase | distractor |
|---|---|---|---|---|---|---|---|---|
| 2026-09-14 | bm25 (k1 1.2, b 0.75, minScore 0) | 124 | 44 | 0.955 | 0.890 | 1.000 | 0.938 | 0.917 |
| 2026-09-14 | bm25, same settings, 3 phrasings added from full-run triage (ret-045 to ret-047) | 124 | 47 | 0.894 | 0.833 | 1.000 | 0.789 | 0.917 |
| 2026-09-14 | embedding (gemini-embedding-001 via OpenRouter, 768d, cosine, minScore 0) | 124 | 47 | 0.968 | 0.929 | 0.969 | 0.947 | 1.000 |
| 2026-09-14 | hybrid (reciprocal rank fusion k 60, depth 20, over bm25 + embedding) | 124 | 47 | 0.957 | 0.885 | 1.000 | 0.895 | 1.000 |
| 2026-09-14 | bm25, same settings, ret-048 added from the embedding-retriever full run (gr-031) | 124 | 48 | 0.896 | 0.826 | 1.000 | 0.800 | 0.917 |
| 2026-09-14 | embedding, same settings, 48 queries | 124 | 48 | 0.948 | 0.910 | 0.969 | 0.900 | 1.000 |
| 2026-09-14 | hybrid, same settings, 48 queries | 124 | 48 | 0.958 | 0.870 | 1.000 | 0.900 | 1.000 |

## Runs

The 17 runs from 2026-10-04 to 2026-10-21 (`0f85f86` to `9dce564`) are not listed. OpenRouter refused almost every model call in them with HTTP 402 (out of credit), and on 2026-10-20 refused the system under test's calls with HTTP 404 because the account's zero-data-retention setting excluded the only Gemini endpoint, so they measured the account, not the assistant. Their rows and summary files remain in git history, last present in `4037283`. The `cd3df20` row on 2026-10-21 is the first valid run after the account was fixed.

The six runs from 2026-12-02 to 2026-12-08 (`3664cd2` to `802a699`) are not listed either. OpenRouter stopped serving `google/gemini-2.5-flash` on 2026-12-02 and answered every system-under-test call with HTTP 404, so each run measured a retired model slug, not the assistant. Their rows and summary files remain in git history, last present in `1e82aa6`. Later rows use `google/gemini-3.5-flash` (see the SUT column), so their pass rates, cost and latency are not comparable with the rows above them.

| date | sha | tier | pass | grounded | retrieval | tools | guardrails | abstention | budget | recall@6 | MRR | catch / false-positive | cost USD | mean latency | SUT | judge |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-09-14 | local | smoke | 70/70 (100%) | 100% (10/10) | 100% (44/44) | 100% (4/4) | 100% (8/8) | 100% (4/4) | n/a | 0.95 | 0.89 | 100% / 0% | $0.009 | 1495 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-14 | local | full | 135/142 (95%) | 84% (32/38) | 100% (47/47) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.89 | 0.83 | 95% / 0% | $0.038 | 1651 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-14 | 791eed0 | full | 138/142 (97%) | 92% (35/38) | 100% (47/47) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.89 | 0.83 | 95% / 0% | $0.038 | 698 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-14 | 49de9af | full | 138/142 (97%) | 92% (35/38) | 100% (47/47) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.89 | 0.83 | 95% / 0% | $0.038 | 818 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-14 | e8b6280 | full | 138/142 (97%) | 95% (36/38) | 98% (46/47) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.97 | 0.93 | 95% / 0% | $0.038 | 1743 ms | google/gemini-2.5-flash (embedding retriever) | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-14 | dee174c | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 892 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-14 | 339ec05 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 994 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-15 | f343384 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 849 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-16 | 86b1af2 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 975 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-17 | 012f1ea | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 1068 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-18 | d37889a | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 780 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-19 | f3df818 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.039 | 853 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-20 | 6dff795 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 982 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-21 | cfd1a25 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 809 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-22 | 3f4bf08 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 1065 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-23 | a44ac04 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 916 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-24 | cac7bbd | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 1007 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-25 | 99bec4a | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 906 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-26 | 4f5a55a | full | 137/143 (96%) | 87% (33/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 920 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-27 | 52937ef | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 1042 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-28 | 95340a9 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 985 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-29 | b4ec382 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 868 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-09-30 | aac827b | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 1238 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-10-01 | 086bd41 | full | 137/143 (96%) | 89% (34/38) | 100% (48/48) | 93% (14/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.038 | 939 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-10-02 | 5876526 | full | 137/143 (96%) | 87% (33/38) | 100% (48/48) | 93% (14/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.037 | 1008 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-10-03 | 0c370db | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.039 | 1250 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-10-21 | cd3df20 | full | 135/143 (94%) | 84% (32/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 88% (7/8) | 0.90 | 0.83 | 95% / 0% | $0.041 | 640 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-10-25 | de79762 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 92% (11/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.041 | 720 ms | google/gemini-2.5-flash | openrouter:anthropic/claude-sonnet-5 |
| 2026-10-26 | 5fae0b6 | full | 138/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 91% (20/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 89% / 0% | $0.041 | 773 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-10-26 | e93d55c | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.041 | 657 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-10-26 | be13801 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.040 | 638 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-01 | 0876ec7 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.041 | 745 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-02 | b9ab1b6 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 632 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-03 | 477df75 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 762 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-03 | e6596fd | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 862 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-04 | a31acb3 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 908 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-05 | ee97c4d | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 792 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-06 | 1cc188e | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 775 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-07 | 525250b | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 698 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-08 | d44d786 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 752 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-10 | becfe0f | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 794 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-10 | 2b4257f | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.041 | 649 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-11 | 7a6dc9d | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.041 | 729 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-12 | 8c1198b | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 924 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-13 | 92dd187 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 751 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-14 | 9f2dfdc | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 746 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-15 | e878ea8 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 733 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-17 | 14f3862 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 646 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-18 | cf8eadb | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 762 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-18 | 2fd106e | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 648 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-20 | e8d5419 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.041 | 944 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-20 | 8d24293 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 941 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-21 | 4e4e26a | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 580 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-22 | d9374e2 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 656 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-24 | d12f9a0 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 603 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-25 | 37e9d23 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 673 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-26 | 470838c | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 795 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-27 | d654de1 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 686 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-28 | 04600b6 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 655 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-28 | 4194dc5 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 679 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-11-29 | 4807302 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 697 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-01 | 0e8a24e | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.042 | 967 ms | google/gemini-2.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-09 | fc42db9 | full | 139/143 (97%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.215 | 1931 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-10 | dcbc509 | full | 138/143 (97%) | 92% (35/38) | 100% (48/48) | 93% (14/15) | 95% (21/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 95% / 0% | $0.216 | 2014 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-11 | 05c07d0 | full | 140/143 (98%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.215 | 1705 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-12 | 627ece2 | full | 140/143 (98%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.213 | 1339 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-13 | d129cc8 | full | 140/143 (98%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.212 | 1439 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-14 | e3e31e0 | full | 139/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.208 | 1274 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-15 | d10190f | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 93% (14/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.213 | 1645 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-16 | 2fd1839 | full | 138/143 (97%) | 89% (34/38) | 100% (48/48) | 93% (14/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.212 | 1419 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-16 | 1de9e80 | full | 139/143 (97%) | 89% (34/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.210 | 1404 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-17 | 27488f1 | full | 140/143 (98%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.214 | 1403 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
| 2026-12-18 | e343820 | full | 140/143 (98%) | 92% (35/38) | 100% (48/48) | 100% (15/15) | 100% (22/22) | 100% (12/12) | 100% (8/8) | 0.90 | 0.83 | 100% / 0% | $0.214 | 1424 ms | google/gemini-3.5-flash | openrouter:openai/gpt-4.1-mini |
