import raw from '@/data/filings.json';
import { analyse } from './analyse';

/** Runs once at build time. The page ships as static HTML with no server or database behind it. */
export const analysis = analyse(raw);
