import type { Category } from './types';

/** Categories kept in storage but not shown anywhere. Their tasks are never deleted. */
export const HIDDEN_SLUGS = new Set(['untasked']);

type Look = { art: string; tint: string; ink: string };
const looks: Record<string, Look> = {
  'spiritual-life': { art: 'spiritual', tint: '#E6DAFF', ink: '#7B5CC4' },
  service: { art: 'service', tint: '#FFD6E2', ink: '#C24C72' },
  scouts: { art: 'scouts', tint: '#FFDCC6', ink: '#B9623A' },
  'youth-meeting': { art: 'youth', tint: '#FFEDAE', ink: '#92690A' },
  choir: { art: 'choir', tint: '#DCE5FF', ink: '#5569B5' },
  'lc-sparkly-touch': { art: 'lc', tint: '#FFDDF1', ink: '#AF4A8C' },
  'study-development': { art: 'study', tint: '#F4E2CF', ink: '#8D5E3C' },
  mobile: { art: 'mobile', tint: '#EBDCFB', ink: '#8658B0' },
  'self-care': { art: 'selfcare', tint: '#FFD9D4', ink: '#B9544F' },
  'family-friends': { art: 'family', tint: '#FFE6D9', ink: '#AD5948' },
  'fun-memories': { art: 'fun', tint: '#FFDCE9', ink: '#B34A70' },
};
const fallback: Look[] = [
  { art: 'flower', tint: '#E6DAFF', ink: '#7B5CC4' },
  { art: 'heart', tint: '#FFD6E2', ink: '#C24C72' },
  { art: 'star', tint: '#FFEDAE', ink: '#92690A' },
];
export const lookFor = (c: Category): Look => looks[c.slug] ?? fallback[Math.abs(c.sortOrder) % fallback.length];
export const art = (name: string) => `/art/${name}.webp`;
