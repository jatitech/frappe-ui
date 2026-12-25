type Announcement = { type: string; count?: number; loading?: boolean }

/**
 * What screen readers hear after typing. ui-sdk's default counts results in
 * English, which an app in another language cannot change, so only the caller's
 * own empty text is read.
 */
export function announceEmpty(emptyText: string) {
  return ({ type, count, loading }: Announcement) =>
    type === 'results' && !count && !loading ? emptyText : null
}
