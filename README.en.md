# Atelier · Jewelry Design Studio

[简体中文](README.md) · **English** · [Project details](https://a279679426.github.io/en/jewelry-atelier-studio.html)

## How do I turn a one-line ring request into a jewelry design brief?

Turn a jewelry brief into a set of design options. Choose materials and finishes, review the interpretation before generation and manage variants by batch.

![Jewelry brief editor with a live design summary](docs/preview.png)

## Quick start

Start the built-in preview with Node.js 22+. Explore the brief editor before configuring image generation.

```sh
npm run dev
```

Visit http://localhost:4318. Enter “Silver studs for everyday wear, with rounded edges”, select earrings and check the summary on the right.

## Usage notes

Opened the studio and passed 10 offline checks. No image provider was contacted.

Drafts and unfinished jobs live in the current browser. Image generation requires `AGNES_API_KEY` in `.env.local` and may consume credits. Run `npm test` for offline checks.

## Files and resources

[worker/studio-client.js](worker/studio-client.js) · [scripts/server.mjs](scripts/server.mjs) · [scripts/test.mjs](scripts/test.mjs) · [DEPLOY.md](DEPLOY.md) · [Detailed guide (Chinese)](GUIDE.zh-CN.md)
