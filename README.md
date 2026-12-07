# AI Design Studio — Human-Like Social Media Graphic Designer

Full-stack **Next.js (App Router + TypeScript)** application powered by the **OpenAI API** (`Responses API`, `Vision`, `GPT-Image`, `Embeddings`, `Structured Outputs`, and `Vision Supervised Fine-Tuning`) and architected to deploy cleanly on **Hostinger Node.js Web Apps**.

## Core Capabilities

1. **4-Pillar Designer Brain (`/train` workspace)**
   - **Design Knowledge Playbooks:** Train typography hierarchy, color contrast, negative copy-space, and platform UI safe-zone rules (vector-embedded via OpenAI `text-embedding-3-small` / `large`).
   - **Visual Reference Swipe File (`DesignDNA`):** Upload high-performing social media graphics; OpenAI Vision reverse-engineers layout archetypes, grid columns, normalized bounding boxes, hex palettes, and typography recipes.
   - **Font Usage & Specimen Profiler:** Upload custom `.ttf` / `.otf` / `.woff2` brand fonts or register Google Fonts; renders a browser `<canvas>` typography specimen sheet analyzed by OpenAI Vision to enforce kerning, line-height, uppercase rules, and font pairings.
   - **Creative Idea & Hook Vault:** Train scroll-stopping social concept archetypes and carousel story arcs.
   - **Preference Flywheel & Vision SFT Export:** Diffs human canvas edits into reusable taste rules and exports multimodal `.jsonl` datasets for OpenAI `/v1/fine_tuning/jobs`.

2. **Human-Like Multi-Stage Social Media Creation Studio**
   - **Stage 1 — Strategist (`POST /api/ai/ideate`):** Consults all 4 trained memory pillars to pitch 3 distinct creative concepts and copy hierarchies.
   - **Stage 2 — Asset Artist (`POST /api/ai/generate-asset`):** Synthesizes negative-space-aware background photography/illustrations via `gpt-image-2.6-flare` / `sunburst` with zero baked-in text.
   - **Stage 3 — Layout Composer (`POST /api/ai/compose`):** Emits strict editable layered `DesignSlide` JSON rendered onto an interactive `1080px` HTML5 `<canvas>` with real brand fonts, contrast scrims, snap guides, multi-slide carousels, and smart cross-format reflow (`4:5`, `1:1`, `9:16`).
   - **Stage 4 — Senior Vision Critic (`POST /api/ai/critique`):** Snapshots the rendered browser canvas PNG and inspects real pixels via OpenAI Vision, scoring across 5 rubric axes with 1-click auto-fix layout patches.

## Local Development

```bash
cp .env.example .env.local
# Add your OPENAI_API_KEY in .env.local (or paste it directly inside Studio Settings in the UI)
npm install
npm run dev
```

Open `http://localhost:3000`.

## Deploying on Hostinger Node.js Web Apps

1. Push this repository to GitHub / GitLab and connect it in Hostinger **Node.js Web Apps** (`Next.js` preset, Build command: `npm run build`, Start command: `npm start`).
2. Add Environment Variables in Hostinger:
   - `OPENAI_API_KEY`: Your OpenAI secret key.
   - `MYSQL_URL`: Your Hostinger MySQL connection URI (`mysql://user:pass@host:3306/dbname`). Tables (`studio_records`) and starter training data initialize automatically on first boot.
   - `S3_BUCKET`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL`: Cloudflare R2 or AWS S3 bucket credentials so Git redeployments preserve uploaded custom fonts and reference images.
