<div align="center">

<a href="https://biswal-prem-5677.github.io/freelance-portfolio/"><img src="og.jpg" alt="Priyabrata Biswal. AI and data systems that hold up in the real world." width="100%"></a>

# Priyabrata Biswal

**Freelance AI and data engineer · Biswal Intelligence Consulting · remote worldwide**

Voice agents, retrieval assistants, predictive models, dashboards and automations,<br>
tested on your own data and handed over so your team can run them without me.

[![Open the live site](https://img.shields.io/badge/Open%20the%20live%20site-D4143A?style=for-the-badge)](https://biswal-prem-5677.github.io/freelance-portfolio/)
[![Start a project](https://img.shields.io/badge/Start%20a%20project-7A1B33?style=for-the-badge)](https://biswal-prem-5677.github.io/freelance-portfolio/#connect)

</div>

---

## Results, measured

| **68.7%** | **0.93** | **262.6 ms** | **29** |
| :---: | :---: | :---: | :---: |
| Recall@K on 140 held-out tasks, against 8.5% for keyword search | Refusal F1: it knows when not to answer | P95 latency, fast enough for live use | Models re-tested after a reported 99% accuracy turned out to be target leakage |

The same numbers, with the methods behind them, are on the [live page](https://biswal-prem-5677.github.io/freelance-portfolio/#proof).

## What I build

- **Voice AI agents** that speak five languages
- **RAG and GraphRAG assistants** that answer from your documents and say when they cannot
- **Predictive and computer-vision models**, checked against honest baselines
- **BI dashboards and reporting** built for decisions, not decoration
- **Workflow and content automation** that removes repeat work

Twenty-two services in all, delivered remotely for clients worldwide, project-based or part-time, in any time zone.

**How a project runs:** Scope (a firm scope and estimate first) → Build (a working version early) → Test (real data, honest baselines) → Hand over (a clean GitHub repo, README and Docker setup).

## Preview

<p align="center">
  <img src="docs/desktop-hero.jpg" width="49%" alt="Home screen: headline, call to action and quick-start choices over a night-sky particle scene">
  <img src="docs/desktop-services.jpg" width="49%" alt="Services: twenty-two services in three groups, with a live preview panel">
</p>
<p align="center">
  <img src="docs/desktop-process.jpg" width="49%" alt="Process: Scope, Build, Test and Hand over, shown as a climb from base camp to the summit">
  <img src="docs/desktop-work.jpg" width="49%" alt="Selected work: four builds, each with the numbers it was measured by">
</p>
<p align="center">
  <img src="docs/desktop-research.jpg" width="49%" alt="Research habit: how a reported 99% accuracy was shown to be target leakage">
  <img src="docs/desktop-faq.jpg" width="49%" alt="Questions people ask before they hire me, as an accordion">
</p>

On a phone the same page reflows into a single column with a floating "Start a project" button:

<p align="center">
  <img src="docs/phone-hero.jpg" width="23%" alt="Phone: home screen">
  <img src="docs/phone-services.jpg" width="23%" alt="Phone: services">
  <img src="docs/phone-faq.jpg" width="23%" alt="Phone: questions">
  <img src="docs/phone-enquiry.jpg" width="23%" alt="Phone: enquiry form with the service already filled in">
</p>

## How the site is built

- **One file, nothing to install.** No framework and no dependencies. The finished page is a single `index.html` of about 1.3 MB with fonts and photos inside it, so any static host can serve it.
- **A scene, not a template.** A WebGL particle world changes shape as you scroll through the page. A route line on the right shows where you are on the climb.
- **Kind to slow devices.** It watches its own frame rate and calms the effects when a device struggles. It honours the reduced-motion setting, and the content stays readable without JavaScript or WebGL.
- **Made for every screen.** Checked at 22 screen sizes, from 320 px phones to ultra-wide monitors, with touch, mouse and keyboard.
- **Keyboard friendly.** Every control can be reached and used from the keyboard. `Ctrl/Cmd + K` (or `/`) opens a quick-jump menu.
- **An enquiry form that never fails silently.** Visitors type the service, budget, timeline and availability in their own words. It sends through FormSubmit, and if that is not possible it hands the same message to their mail app, Gmail or the clipboard. Unsent drafts stay on their own device.
- **A booking calendar that does the time-zone sums.** Slots are shown in the visitor's own time zone beside India time, with a choice of quote currency.
- **Private by design.** The email address is never printed on the page. It is put together in the browser only when someone clicks an email button.

---

<details>
<summary><strong>For the owner: publish, edit, and things to know</strong></summary>

### Publish it (about two minutes)

1. Make sure `index.html`, `og.jpg` and `.nojekyll` sit in the root of this repository.
2. On GitHub open **Settings > Pages**.
3. Under *Build and deployment* set **Source: Deploy from a branch**, **Branch: main**, **Folder: / (root)**, then **Save**.
4. Wait a minute or two. The site is then live at https://biswal-prem-5677.github.io/freelance-portfolio/ and that is the link to share.

### What is in here

| Path | What it is |
| --- | --- |
| `index.html` | The whole website in one file: design, code, fonts and photos. Nothing external to load. |
| `og.jpg` | The 1200 x 630 preview card shown when the link is shared on WhatsApp, LinkedIn, X or email. |
| `.nojekyll` | Tells GitHub Pages to serve the files exactly as they are. |
| `docs/` | The preview pictures used in this README. |
| `source/` | The editable parts and the build script that produces `index.html`. |

### Editing the site

Change wording in `source/src/parts/*.html` (or colours and layout in `source/src/x_*.css`), then rebuild.
Only Python 3 is needed, no packages:

```
cd source
python3 build8.py            # writes source/dist/index.html
cp dist/index.html ../index.html
```

Commit and push, and GitHub Pages updates itself.
The share-card address is the `SITE` line near the top of `source/build8.py`. If you move to your own domain, change it there and rebuild.

### Good to know

- **Enquiry form.** It sends through FormSubmit. The very first submission triggers a one-time confirmation email to your inbox. Click the link in it once, and later enquiries arrive normally. If the network call fails for any reason, the form shows ways to deliver the same structured message anyway: open the visitor's mail app, open Gmail in a new tab, copy the message, or copy the email address.
- **Before you share the link, send yourself one test enquiry.** Do it from the live address, not from a downloaded copy of `index.html` (FormSubmit expects a page that has a web address). Then open the confirmation email it sends you and click the link in it; if you cannot find it, look in Spam or Promotions. Until you have done this once, the form does not claim anything was sent; it offers the email options instead.
- **Drafts.** What a visitor types is kept on their own device while they write, so a reload does not lose it. It is cleared once the enquiry is sent.
- **Quick-start chips and FAQ.** The five chips under the hero buttons open the form with a service already filled in. Their labels are in `source/src/parts/hero.html`. The eight questions and answers are in `source/src/parts/faq.html`; edit the wording there and rebuild.
- **Email privacy.** The address is never written in the page text. The email buttons assemble it only when clicked, and the Copy email buttons copy it without showing it.
- **Fallbacks.** Without WebGL the page shows a static version of the world. Visitors who prefer reduced motion get no animation at all.
- **Brand logos.** None are drawn by hand; the tool chips use neutral icons. Official logo files can be embedded if you have them.
- **Repository details.** The description, website link and topics shown at the top of the GitHub page are set in the repository's *About* box (the gear icon beside it).

</details>

---

<div align="center">

© Priyabrata Biswal. All rights reserved.<br>
The photos, text and design of this site belong to Priyabrata Biswal. Please do not republish them as your own.

</div>
