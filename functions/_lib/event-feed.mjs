import { getLumaMap } from './luma-map.mjs';
import { fetchMeetupRecentEvents } from './meetup-api.mjs';
import {
  EVENT_LIMIT,
  normalizeMeetupEvent,
  renderErrorStateCard,
  renderRecentEventsMarkup,
  selectRecentEvents,
} from './recent-events.mjs';

const DEFAULT_CACHE_TTL_SECONDS = 120;
function getCacheTtlSeconds(env) {
  const value = Number.parseInt(String(env.RECENT_EVENTS_CACHE_TTL_SECONDS ?? ''), 10);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_CACHE_TTL_SECONDS;
}

function buildCacheKey(requestUrl, groupUrlname) {
  const cacheUrl = new URL('/__recent-events-cache__', requestUrl);
  cacheUrl.searchParams.set('group', groupUrlname);
  return new Request(cacheUrl.toString(), { method: 'GET' });
}

async function buildRecentEventsMarkup(env) {
  const payload = await fetchMeetupRecentEvents(env, fetch, EVENT_LIMIT);
  const lumaMap = getLumaMap(env);
  const selectedEvents = selectRecentEvents({
    upcomingEvents: payload.upcomingEvents,
    pastEvents: payload.pastEvents,
  });

  const normalizedEvents = selectedEvents.map((event) =>
    normalizeMeetupEvent(event, lumaMap[String(event?.id ?? '')]),
  );

  return renderRecentEventsMarkup(normalizedEvents, payload.groupUrlname);
}

async function getRecentEventsMarkup(context) {
  const groupUrlname = String(context.env.MEETUP_GROUP_URLNAME ?? '').trim();
  const cacheRequest = buildCacheKey(context.request.url, groupUrlname);
  const cachedResponse = await caches.default.match(cacheRequest);

  if (cachedResponse) {
    return cachedResponse.text();
  }

  const markup = await buildRecentEventsMarkup(context.env);
  const ttlSeconds = getCacheTtlSeconds(context.env);
  const cacheResponse = new Response(markup, {
    headers: {
      'Cache-Control': `public, max-age=${ttlSeconds}`,
      'Content-Type': 'text/html; charset=utf-8',
    },
  });

  context.waitUntil(caches.default.put(cacheRequest, cacheResponse.clone()));

  return markup;
}

export async function eventFeed(context) {
  try {
    return await getRecentEventsMarkup(context);
  } catch {
    console.error('Failed to load recent Meetup events');
    return renderErrorStateCard(context.env.MEETUP_GROUP_URLNAME);
  }
}
