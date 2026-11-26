/** The iCal feed is served by this same deployment's /api/ical Vercel function. */
export function icalFeedUrl(token: string): string {
  return `${window.location.origin}/api/ical?token=${token}`;
}
