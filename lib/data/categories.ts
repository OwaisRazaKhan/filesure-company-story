/** Kept apart from records.ts so the browser does not download the validation library. */
export const CATEGORIES = ['Incorporation', 'Accounts', 'Annual returns', 'Company events', 'Unreadable'] as const;
export type RecordCategory = (typeof CATEGORIES)[number];
