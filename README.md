# SeedSwap Compatibility

Which games run with [SeedSwap](https://github.com/Hinoaaaaaf212/SeedSwap) on a Switch 2, in a host and
from the HOME menu.

**[Open the list](https://simply0001.github.io/seedswap-compatibility/)**

## Add a report

[Open a game report](../../issues/new?template=report.yml), say how it went and drop in screenshots.
GPT-6 Luna turns it into an entry and opens a pull request with it. Once that's merged, the game shows
up on the list. Edit the report to change the entry.

## How it works

- The site is plain HTML, CSS and JavaScript. All games are in `data/games.json`, screenshots in `img/`.
- `.github/workflows/format-report.yml` runs on each new or edited report. It sends the text and up to
  6 screenshots to the OpenAI Responses API (`gpt-6-luna`, flex processing), checks the answer, strips
  metadata from the screenshots, and opens a pull request.
- When flex is busy it waits and tries again, then falls back to standard processing.
- `.github/workflows/pages.yml` publishes the site on every push to `main`.

## Setup

1. Settings → Pages → Source: **GitHub Actions**.
2. Settings → Secrets and variables → Actions → New repository secret: `OPENAI_API_KEY`.
3. Settings → Actions → General → Workflow permissions: **Read and write**, and tick **Allow GitHub
   Actions to create and approve pull requests**.
4. Issues → Labels → New label: `report`.

Optional repository variables: `OPENAI_MODEL` (default `gpt-6-luna`) and `OPENAI_SERVICE_TIER`
(default `flex`).

## Credits

- Ubuntu font, Ubuntu Font Licence (`licenses/UBUNTU-FONT-LICENCE.txt`).
