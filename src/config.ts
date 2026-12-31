/**
 * Every personal detail on the site lives here.
 * A value is treated as a placeholder while it still contains [brackets], <angle brackets> or example.com.
 * Replace it and the "placeholder" marking disappears everywhere it is used.
 */
export const config = {
  name: '[Your Name]',
  title: 'Software Engineer | Java | Spring Boot | Distributed Systems | AWS & GCP | Agentic AI',
  experience: '2.5 years',
  location: '[City], India',
  email: 'your.email@example.com',
  githubUsername: 'vproject2026',
  linkedinUrl: 'https://www.linkedin.com/in/<username>',
  leetcodeUrl: 'https://leetcode.com/u/<username>',
  /** Put your file in /public and update this name. */
  resumeFile: 'resume-placeholder.pdf',
  /** Public URL after deployment. Used for canonical, Open Graph and sitemap. */
  siteUrl: 'https://vproject2026.github.io',

  certifications: [
    { name: 'AWS Developer Certification', date: '[Month Year]', url: '[credential URL]' },
    { name: 'GCP Developer Certification', date: '[Month Year]', url: '[credential URL]' },
  ],

  roles: [
    {
      title: 'Software Engineer',
      company: '[Current company]',
      period: '[Month Year] to present',
      domain: 'Fintech',
      points: [
        '[Service you own: what it does, who calls it, and your part in its design]',
        '[Integration or event flow you built with Kafka, Redis or gRPC, and the problem it solved]',
        '[Production issue you diagnosed: the symptom, the root cause and the fix]',
      ],
      stack: ['Java', 'Spring Boot', 'Kafka', 'Redis', '[Edit to match the role]'],
    },
    {
      title: '[Previous title]',
      company: '[Previous company, or remove this entry]',
      period: '[Month Year] to [Month Year]',
      domain: '[Domain]',
      points: [
        '[Feature or batch job you delivered, with its scope]',
        '[Testing, CI/CD or observability work you contributed]',
      ],
      stack: ['Java', 'Spring Batch', 'SQL', '[Edit to match the role]'],
    },
  ],
}

export const isPlaceholder = (v: string) => /[[\]<>]|example\.com|placeholder/.test(v)
export const githubUrl = `https://github.com/${config.githubUsername}`
export const repoUrl = (repo: string) => `${githubUrl}/${repo}`
