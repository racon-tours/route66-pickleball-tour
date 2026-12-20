import type { Config } from "@netlify/functions";
import { seatsLeft, saveSeats } from "../lib/availability.mts";

/**
 * Every 15 minutes: copy seats left per departure from the club-kit Worker into the "availability" blob store, so the
 * "today's seats and prices" email (kind=availability in waitlist.mts) can show them without waiting on the Worker.
 * A failed read keeps the last copy; the email drops the seat count once the copy is over 3 hours old.
 */
export default async () => {
  const seats = await seatsLeft(25000);
  if (seats) await saveSeats(seats);
  else console.warn("avail-seats: no seat count this time; keeping the last copy");
};

export const config: Config = { schedule: "*/15 * * * *" };
