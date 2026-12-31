// Renders the page to static HTML and writes SEO files from src/config.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { render, config, isPlaceholder, githubUrl } from '../.ssr/entry-server.js'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const named = !isPlaceholder(config.name)
const live = !isPlaceholder(config.siteUrl)
const title = `${named ? `${config.name}, ` : ''}Software Engineer | Java, Spring Boot, AWS, GCP`
const description = 'Software Engineer with 2.5 years of experience in Java, Spring Boot and distributed systems. Projects in payments, banking, cloud and agentic AI.'
const base = config.siteUrl.replace(/\/$/, '')
const person = {
  '@context': 'https://schema.org', '@type': 'Person', jobTitle: 'Software Engineer', description,
  knowsAbout: ['Java', 'Spring Boot', 'Distributed systems', 'Apache Kafka', 'Redis', 'AWS', 'Google Cloud', 'Agentic AI'],
  ...(named && { name: config.name }), ...(live && { url: base }),
  sameAs: [githubUrl, config.linkedinUrl].filter((u) => !isPlaceholder(u)),
}
const head = [
  `<title>${esc(title)}</title>`,
  `<meta name="description" content="${esc(description)}" />`,
  '<meta property="og:type" content="website" />',
  `<meta property="og:title" content="${esc(title)}" />`,
  `<meta property="og:description" content="${esc(description)}" />`,
  `<meta property="og:image" content="${live ? `${base}/` : './'}og.png" />`,
  '<meta name="twitter:card" content="summary_large_image" />',
  live ? `<link rel="canonical" href="${base}/" />\n    <meta property="og:url" content="${base}/" />` : '<!-- Set siteUrl in src/config.ts to add canonical and og:url -->',
  `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`,
].join('\n    ')

const file = 'dist/index.html'
writeFileSync(file, readFileSync(file, 'utf8').replace('<!--head-->', () => head).replace('<!--app-->', () => render()))
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n${live ? `Sitemap: ${base}/sitemap.xml\n` : ''}`)
if (live) writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}/</loc></url></urlset>\n`)
console.log(`Prerendered. Placeholders: name ${!named}, siteUrl ${!live}`)
