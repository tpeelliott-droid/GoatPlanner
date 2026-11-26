import type { VercelRequest, VercelResponse } from "@vercel/node";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

// Deployed as a Vercel Serverless Function (not a Firebase Cloud Function —
// this project only uses Firebase for Auth/Firestore/Storage, and Vercel
// already hosts the app, so this avoids needing the Firebase Blaze plan).
//
// Requires a FIREBASE_SERVICE_ACCOUNT_BASE64 env var on the Vercel project:
// base64-encode your Firebase service account JSON (Project settings →
// Service accounts → Generate new private key) and paste the one-line
// result as the env var value. Base64 avoids newline-escaping issues with
// the private_key field in Vercel's env var UI.

function getDb() {
  if (getApps().length === 0) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
    if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 is not set");
    const serviceAccount = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
    initializeApp({ credential: cert(serviceAccount) });
  }
  return getFirestore();
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateUTC(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function formatDateOnly(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

interface IcsEvent {
  id: string;
  title: string;
  start: Timestamp;
  end: Timestamp;
  allDay: boolean;
  location?: string;
  notes?: string;
  updatedAt: Timestamp | null;
}

/** Builds a minimal RFC 5545 ICS feed — no external deps needed for this small shape. */
function buildIcsFeed(events: IcsEvent[], calendarName: string): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Goat Track Planner//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(calendarName)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT4H",
  ];

  for (const event of events) {
    const start = event.start.toDate();
    const end = event.end.toDate();
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${event.id}@goattrackplanner`);
    lines.push(`DTSTAMP:${formatDateUTC(new Date())}`);
    if (event.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${formatDateOnly(start)}`);
      lines.push(`DTEND;VALUE=DATE:${formatDateOnly(end)}`);
    } else {
      lines.push(`DTSTART:${formatDateUTC(start)}`);
      lines.push(`DTEND:${formatDateUTC(end)}`);
    }
    lines.push(`SUMMARY:${escapeText(event.title)}`);
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
    if (event.notes) lines.push(`DESCRIPTION:${escapeText(event.notes)}`);
    if (event.updatedAt) lines.push(`LAST-MODIFIED:${formatDateUTC(event.updatedAt.toDate())}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = typeof req.query.token === "string" ? req.query.token : undefined;
  if (!token) {
    res.status(400).send("Missing token");
    return;
  }

  try {
    const db = getDb();

    const userSnap = await db.collection("users").where("icalToken", "==", token).limit(1).get();
    if (userSnap.empty) {
      res.status(404).send("Feed not found");
      return;
    }

    const eventsSnap = await db.collection("events").where("deletedAt", "==", null).get();
    const events = eventsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as IcsEvent & { status?: string })
      .filter((e) => e.status !== "cancelled");

    const ics = buildIcsFeed(events, "Goat Track Planner");
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(200).send(ics);
  } catch (err) {
    console.error(err);
    res.status(500).send("Internal error");
  }
}
