# Puter Chat

Multi-model AI chat and image generation in the browser — powered by [Puter.js](https://docs.puter.com/). No API keys, no backend, no developer bill.

Sign in with Puter, pick a model, and chat or generate images. Usage is covered by each visitor’s Puter account (User-Pays).

## Features

- **Chat** — Stream replies from Claude, GPT, Gemini, Grok, DeepSeek, OpenRouter, and 400+ other models
- **Image** — Generate with Nano Banana, GPT Image, FLUX, and other models whose name/id looks like image generation (including OpenRouter `gpt-image-*`)
- **Files** — Attach images, videos, or documents (PDF/DOC/TXT) for vision and file analysis
- **Markdown + math** — GFM and KaTeX (`\[...\]`, `$...$`) in assistant replies
- **Safe to publish** — No secrets; frontend-only against the user’s own Puter account

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). The first AI call opens Puter sign-in.

```bash
npm run build    # production build → dist/
npm run preview  # preview the build locally
```

## How it works

| Mode | API |
|------|-----|
| Chat | `puter.ai.chat(messages, { model, stream: true })` |
| Image (most models) | `puter.ai.txt2img({ prompt, model })` |
| Image (Gemini image chat) | `puter.ai.chat(..., { image_config })` + stream `part.image` |
| Documents | `puter.fs.write` then `{ type: "file", puter_path }` |

Puter’s **User-Pays** model means each visitor uses their own allowance. You as the app host don’t pay for their AI usage.

## Deploy

Static hosting works (GitHub Pages, Vercel, Netlify, Cloudflare Pages):

```bash
npm run build
```

Point the host at `dist/`. HTTPS helps Puter auth popups work reliably. No environment variables required.

## Stack

- Vite + React 19
- [`@heyputer/puter.js`](https://www.npmjs.com/package/@heyputer/puter.js)
- `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`

## License

MIT
