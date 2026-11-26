# best-household-budget-site-20261126-1457

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/s8fr2hf/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/s8fr2hf/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A household budget site for the Alvarez family — two adults, two kids, one shared pot of money. It tracks income and spending by category, shows the month at a glance with a donut chart and a six-month income-vs-spending chart, keeps a running balance across all months, compares each category's spending against its monthly budget, and explains what the numbers mean on an Insights page. Add, edit or delete any transaction, set any budget, update the savings goal — everything is saved in the browser (localStorage) and every total, chart and insight updates at once. It works on a desktop and on a phone, from static files with no network request.

The demo data is fictional (November 2026, invented figures for the Alvarez household) — nothing is linked to a real bank account, and the demo can be reset from the footer any time.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Then open `out/app/index.html` in a browser, or serve `out/app/` with any static file server. `main.ts` (Node 22, standard library only) copies `app/` and `screenshots/` into the output directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=hwnj64tj&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
