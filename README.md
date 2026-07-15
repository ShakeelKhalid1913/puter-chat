# Puter Chat

A React chat + image app powered by [Puter.js](https://docs.puter.com/). Talk to hundreds of free AI models, generate images, and attach files — **no API keys, no backend, no cost to you as the developer**.

Users sign in with their own [Puter](https://puter.com) account. Usage is billed to them (User-Pays), so you can host this publicly without sharing secrets.

## Features

- **Chat** — stream replies from Claude, GPT, Gemini, Grok, DeepSeek, Llama, OpenRouter models, and more
- **Image mode** — generate with Nano Banana, GPT Image, FLUX, OpenRouter image models, and others (auto-filtered by model name)
- **File attachments** — images/videos for vision; PDF/DOC/TXT uploaded via Puter FS for document analysis
- **Markdown + math** — GFM, code blocks, and LaTeX (`\(…\)`, `\[…\]`) rendered with KaTeX
- **Live model list** — from `puter.ai.listModels()`, with search and provider filters

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). The first AI call opens Puter sign-in in the browser.

### Scripts

| Command        | Description              |
| -------------- | ------------------------ |
| `npm run dev`  | Local development server |
| `npm run build`| Production build → `dist`|
| `npm run preview` | Preview the production build |

## How it works

| Mode  | API | Notes |
| ----- | --- | ----- |
| Chat  | `puter.ai.chat(messages, { stream: true })` | Multi-turn history; image chunks shown when models return them |
| Image | `puter.ai.txt2img({ prompt, model })` | Used for Nano Banana, GPT Image, FLUX, etc. Gemini image-chat models use `chat()` instead |

Puter’s User-Pays model means **you never store provider keys**. Each visitor pays from their own Puter allowance.

## Deploy

Build static assets and host anywhere (GitHub Pages, Vercel, Netlify, Cloudflare Pages):

```bash
npm run build
```

Serve the `dist/` folder. No environment variables required.

## Security

Safe to publish as a **public** repo:

- No API keys or `.env` secrets in the project
- AI calls run in the user’s browser against **their** Puter account
- Do not add a shared backend key later — that would create billing/abuse risk for you

## Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/)
- [`@heyputer/puter.js`](https://docs.puter.com/)
- `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`

## License

MIT
