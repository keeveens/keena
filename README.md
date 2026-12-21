# Koala 3D

Interactive 3D koala (three.js). Static site, no build dependencies.

## Edit the content
Everything editable is in **`notes.js`**: the koala's message (with optional image), the postcard (caption, text, links, date),
the "you got a message" bubble, and the background song (put the file in `audio/`).

## Run locally
Open `index.html`, or `npx serve .`. Check it with `npm run check`, build with `npm run build` (output: `dist/`).

## Deploy (GitHub -> Vercel, automatic)
`.github/workflows/deploy.yml` checks and deploys on every push: **main = production**, pull requests = preview.

One-time setup:
1. Push this folder as its own GitHub repo (the repo root must contain `index.html`).
2. `npm i -g vercel`, then in this folder run `vercel link` and create/choose the project.
   This writes `.vercel/project.json` containing `orgId` and `projectId`.
3. Create a token at https://vercel.com/account/tokens.
4. In GitHub: Settings -> Secrets and variables -> Actions -> add
   `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
5. Push to `main`. The Actions tab shows the run, and the site updates when it finishes.

Tip: leave Vercel's own Git integration disconnected for this project, otherwise every push deploys twice.
