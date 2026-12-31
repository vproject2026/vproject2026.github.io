# Software Engineer portfolio

Static site built with React, TypeScript, Tailwind CSS, Framer Motion and Lucide. The page is prerendered to HTML at build time.

## Run

```bash
npm install
npm run dev      # local development
npm run check    # types, skill mapping and diagram geometry
npm run build    # static output in dist/
```

## Replace the placeholders

1. Edit `src/config.ts`: name, email, LinkedIn and LeetCode links, roles and certifications. Amber dashed marking disappears as each value is replaced.
2. Copy your resume PDF into `public/` and set `resumeFile` to its name.
3. Create the repositories listed in `src/data/projects.ts` and `src/data/labs.ts`, or change `repo` to match existing ones. Links return 404 until a repository exists and is public.
4. Remove or adjust any project text that does not match your implementation.

`githubUsername` turns on the public activity chart. `siteUrl` adds the canonical link, absolute preview image URL and sitemap.

## Deploy

Every push to `main` is checked, built and published to https://vproject2026.github.io by `.github/workflows/pages.yml`.

Any other static host works too. Build command: `npm run build`. Output directory: `dist`. No server, database or API key is needed.
