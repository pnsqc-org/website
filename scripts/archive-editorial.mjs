import assert from 'node:assert/strict';

// Keep the captured author IDs on matching credits. New credits have local IDs.
export function applyEditorialChanges(edition, people, talks) {
  const sessions = new Map(edition.schedule.flatMap((d) => d.sessions.map((s) => [s.id, s])));
  for (const person of people) {
    if (!person.id) {
      person.id = 'local-person-' + person.slug;
      person.source = { local: true };
    }
  }
  for (const talk of talks) {
    const local = !talk.id;
    if (local) {
      talk.id = 'local-talk-' + talk.slug;
      talk.source = { local: true, scheduleItemIds: [] };
      if (talk.sessionId != null) {
        const session = sessions.get(talk.sessionId);
        assert(session, 'Unknown session for ' + talk.slug);
        const id = 'item-' + talk.slug;
        talk.source.scheduleItemIds.push(id);
        session.items.push({
          id,
          type: 'local',
          presentationSlug: talk.slug,
          order: Math.max(0, ...session.items.map((i) => i.order || 0)) + 1,
        });
      }
    } else assert(talk.sessionId == null, 'Imported schedule links are protected');
    talk.speakerSlugs ??= [];
    talk.presenterSpeakerSlugs ??= [];
    const categories = {
      paper: 'paper-presenters',
      workshop: 'workshops',
      keynote: 'keynote-speakers',
      invited: 'invited-speakers',
      panel: 'panels',
      session: 'special-guests',
    };
    assert(Object.hasOwn(categories, talk.presentationType), 'Unknown presentation type');
    if (
      local ||
      (talk.categorySlug !== categories[talk.presentationType] &&
        talk.presentationType !== 'session')
    ) {
      talk.categorySlug = categories[talk.presentationType];
      talk.categoryId = edition.categories.find((c) => c.slug === talk.categorySlug)?.id ?? null;
    }
    if (talk.authors || talk.presentationType === 'paper') {
      const original = new Map((talk.authors || []).map((a) => [a.slug, a]));
      talk.authors = talk.speakerSlugs.map((slug, index) => ({
        ...(original.get(slug) || { id: 'credit-' + slug, slug, institutions: [] }),
        order: index + 1,
        presenter: talk.presenterSpeakerSlugs.includes(slug),
      }));
    }
  }
}

// Validate the entire graph before filtering so restoring a hidden record is safe.
export function publicRecords(edition, people, talks) {
  const speakers = people.filter((s) => s.visible !== false);
  const shown = new Set(speakers.map((s) => s.slug));
  const hiddenSessions = new Set();
  for (const d of edition.schedule) {
    d.sessions = d.sessions.filter((s) => {
      if (s.visible === false) hiddenSessions.add(s.id);
      return s.visible !== false;
    });
  }
  edition.conference.workshopSessionIds = edition.conference.workshopSessionIds.filter(
    (id) => !hiddenSessions.has(id),
  );
  const scheduled = new Set(
    edition.schedule.flatMap((d) =>
      d.sessions.flatMap((s) => s.items.map((i) => i.presentationSlug)),
    ),
  );
  const presentations = talks.filter(
    (t) => t.visible !== false && (!t.source.scheduleItemIds.length || scheduled.has(t.slug)),
  );
  const published = new Set(presentations.map((t) => t.slug));
  for (const t of presentations) {
    if (t.speakerSlugs.some((k) => !shown.has(k))) delete t.submissionBiography;
    t.speakerSlugs = t.speakerSlugs.filter((k) => shown.has(k));
    t.presenterSpeakerSlugs = t.presenterSpeakerSlugs.filter((k) => shown.has(k));
    if (t.authors) t.authors = t.authors.filter((a) => shown.has(a.slug));
  }
  for (const d of edition.schedule)
    for (const session of d.sessions) {
      const items = session.items.filter(
        (i) => !i.presentationSlug || published.has(i.presentationSlug),
      );
      if (items.length !== session.items.length) delete session.description;
      session.items = items;
      for (const i of items)
        if (
          i.speakerSlug &&
          (!shown.has(i.speakerSlug) ||
            !presentations
              .find((t) => t.slug === i.presentationSlug)
              ?.speakerSlugs.includes(i.speakerSlug))
        )
          delete i.speakerSlug;
    }
  return { speakers, presentations };
}
