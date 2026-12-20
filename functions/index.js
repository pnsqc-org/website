// Homepage handler: injects the recent-events carousel into the static `/` response.
import { eventFeed } from './_lib/event-feed.mjs';
const TRACK_SELECTOR = '#recent-events [data-carousel-track]';

class RecentEventsTrackRewriter {
  constructor(markup) {
    this.markup = markup;
  }

  element(element) {
    element.setInnerContent(this.markup, { html: true });
    element.removeAttribute('data-recent-events-state');
    element.setAttribute('data-recent-events-state', 'ready');
  }
}

export async function onRequest(context) {
  const staticResponse = await context.next();
  if (!staticResponse.headers.get('content-type')?.includes('text/html')) return staticResponse;

  const markup = await eventFeed(context);
  const rewrittenResponse = new HTMLRewriter()
    .on(TRACK_SELECTOR, new RecentEventsTrackRewriter(markup))
    .transform(staticResponse);

  rewrittenResponse.headers.set('Cache-Control', 'no-store');

  return rewrittenResponse;
}
