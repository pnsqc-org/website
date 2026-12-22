import { eventFeed } from '../_lib/event-feed.mjs';

export async function onRequestGet(context) {
  return new Response(await eventFeed(context), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
