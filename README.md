# Priyabrata Biswal: freelance portfolio

One-page portfolio for **Biswal Intelligence Consulting** (freelance AI and data engineering, remote worldwide).
The page is a single night climb: a particle world that changes shape as you scroll, from moonrise to the summit.

Live address once GitHub Pages is on: https://biswal-prem-5677.github.io/freelance-portfolio/

## Publish it (about two minutes)

1. Make sure `index.html`, `og.jpg` and `.nojekyll` sit in the root of this repository.
2. On GitHub open **Settings > Pages**.
3. Under *Build and deployment* set **Source: Deploy from a branch**, **Branch: main**, **Folder: / (root)**, then **Save**.
4. Wait a minute or two. The site is then live at the address above. That is the link to share.

## What is in here

| File | What it is |
| --- | --- |
| `index.html` | The whole website in one file: design, code, fonts and photos. Nothing external to load. |
| `og.jpg` | The 1200 x 630 preview card shown when the link is shared on WhatsApp, LinkedIn, X or email. |
| `.nojekyll` | Tells GitHub Pages to serve the files exactly as they are. |
| `source/` | The editable parts and the build script that produces `index.html`. |

## Editing the site

Change wording in `source/src/parts/*.html` (or colours and layout in `source/src/x_*.css`), then rebuild.
Only Python 3 is needed, no packages:

```
cd source
python3 build8.py            # writes source/dist/index.html
cp dist/index.html ../index.html
```

Commit and push, and GitHub Pages updates itself.
The share-card address is the `SITE` line near the top of `source/build8.py`. If you move to your own domain, change it there and rebuild.

## Good to know

- **Enquiry form.** It sends through FormSubmit. The very first submission triggers a one-time confirmation email to your inbox. Click the link in it once, and later enquiries arrive normally. If the network call fails for any reason, the form shows ways to deliver the same structured message anyway: open the visitor's mail app, open Gmail in a new tab, copy the message, or copy the email address.
- **Before you share the link, send yourself one test enquiry.** Do it from the live address, not from a downloaded copy of `index.html` (FormSubmit expects a page that has a web address). Then open the confirmation email it sends you and click the link in it; if you cannot find it, look in Spam or Promotions. Until you have done this once, the form does not claim anything was sent; it offers the email options instead.
- **Drafts.** What a visitor types is kept on their own device while they write, so a reload does not lose it. It is cleared once the enquiry is sent.
- **Quick-start chips and FAQ.** The five chips under the hero buttons open the form with a service already filled in. Their labels are in `source/src/parts/hero.html`. The eight questions and answers are in `source/src/parts/faq.html`; edit the wording there and rebuild.
- **Email privacy.** The address is never written in the page text. The email buttons assemble it only when clicked, and the Copy email buttons copy it without showing it.
- **Fallbacks.** Without WebGL the page shows a static version of the world. Visitors who prefer reduced motion get no animation at all.
- **Brand logos.** None are drawn by hand; the tool chips use neutral icons. Official logo files can be embedded if you have them.
- **Keyboard.** Press `Ctrl/Cmd + K` (or `/`) for the quick-jump menu.
