const primary = '#f4f7fb';
const regular = '#d1d9e6';
const metadata = { size: 12, weight: 500, color: regular };

// GitHub renders the native README section headings at 20px/600 in its active theme.
export const profileType = {
  display: { size: 30, weight: 700, color: primary, tracking: -1 },
  heading: { size: 20, weight: 600, color: primary, tracking: -.53 },
  subtitle: { size: 16, weight: 600, color: primary, tracking: -.2 },
  body: { size: 14, weight: 400, color: regular },
  metadata,
  eyebrow: { ...metadata, color: '#83d6c9', family: 'mono', tracking: .55 },
  live: { ...metadata, color: '#80e8ac' },
};
