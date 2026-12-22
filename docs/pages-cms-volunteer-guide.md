# PNSQC volunteer content editing

## Editing the 2026 conference archive

Open **Archive → Speakers By Year → 2026** on a desktop or phone to review the results. The menu supports three levels. The year opens a landing page with links to the schedule, keynotes and invited speakers, workshops and paper presenters. The 2025 link remains alongside 2026.

Use **Website Pages** to find `/archive/2026/` or any of its four directory or schedule URLs. Edit the header, introduction, SEO and standard blocks there. The landing page uses a Card Grid with four destinations. Keep those paths stable. Update incoming links before unpublishing a page. The structured program is generated separately.

### Correct a person or presentation

1. Open **Archive - 2026 speakers and authors**. Search by name. Correct the full name, professional title, affiliation or biography as they were in 2026. Choose a local photograph from Images. For a replacement, upload a new file under `images/archive/2026/speakers/`. Clearing a photo removes the reference only. Never overwrite a shared photo.
2. Open **Archive - 2026 presentations and workshops**. Search by title. Correct the title, type, abstract and objectives. HTML fields support plain text, paragraphs, lists, emphasis and safe links. Leave unknown details blank. Keep combined biographies with the submission until individual attribution has been confirmed.
3. Select **All authors and speakers in credit order** first. Select the people who actually spoke under **Presenters from the list above**. Coauthors belong only in the first list unless they also presented. These choices control directory membership and credits. Check the presentation and profile links after saving.
4. Add a published paper, slides or recording only when a destination exists. Use a complete HTTPS URL or an existing local path under `/docs/`. Leave unavailable resources blank.
5. Set **Directory order** to move a record within its group. Smaller numbers come first. Leaving it blank keeps normal sorting. Use **Show in archive** to hide or restore a person, presentation or session. A hidden session also hides talks that only appear in that session. Review surrounding prose for mentions of a hidden person. Visibility does not remove media files.

### Add missing historical content

Create the person first, then create a presentation in the same year. Enter a unique permanent lowercase slug such as `quality-in-practice`. Use letters, digits and single hyphens. The slug must keep matching the saved path. Never change an existing slug to correct a display name or title.

Choose the presentation type, then add the appropriate people and presenters. For papers, copy the numeric track ID from **Archive - 2026 conference and schedule**. For a new talk, enter an existing session ID to include it in the schedule, or leave the ID blank for a directory-only addition. Imported talks retain their original session links. Use workshop sessions for workshops. Save and check the year page and corresponding detail links.

### Correct the schedule

In **Archive - 2026 conference and schedule**, open the relevant day and session. Edit the room, description or local times using 24-hour HH:MM values. Enter dates as YYYY-MM-DD and use the named conference time zone, normally `America/Los_Angeles`. Concurrent sessions may share times. Keep imported identifiers intact. Use order fields for items within a session.

Renaming and deleting collection records are disabled. A build also rejects dangling references. Hide records for reversible corrections. For permanent removal, first resolve references and have the website team review the source change. Historical edits use local files and do not update MeetingHand, active conference settings or shared biographies.

## Website Pages

Choose **Website Pages** to edit About, Contact, governance policies, Become a Sponsor,
Author Resources, Write & Present, Poster Papers, Innovation Day overview/sponsors/donations,
Volunteer, Make a Donation, Proceedings, Board & Organization or Conference Sponsors. Filter by category or search the title or public URL. These pages share
the same reusable sections. Existing tracks, biographies, navigation, homepage and
footer remain in their own editors.

1. Start with a unique lowercase URL such as `/community/`. Keep the default
   **unpublished** status while drafting. Add the title, SEO title and description
   before publishing. The editor generates permanent IDs and reserves your URL.
   File deletion and renaming are disabled.
2. Under **Blocks**, add Rich Text, Call to Action, Card Grid, Information List,
   Image and Text, Payment Links, Table, Document List, People Cards, Recent Events, Sponsors or Newsletter. Drag sections to reorder them. You may repeat
   section types, remove sections, and add/reorder/remove cards, buttons and entries.
3. Toggle **Visible** to hide or restore content. An empty section can still show
   its heading/panel, so hide the whole section when appropriate.
4. Rich Text uses Markdown: blank lines separate paragraphs, `**bold**` emphasizes
   text, `- item` creates a list, and `[label](/about/)` adds a link. Use the Heading
   field for section headings; body subheadings start at `###`. No HTML or embeds.
   Adjacent Prose sections share a panel. Choose approved card layouts and icons.
5. Select images through the existing Images picker and enter descriptive alternative
   text. Links accept existing site paths, HTTPS URLs and simple `mailto:` addresses.
6. For donations, select the approved payment group. Amounts and Stripe destinations
   are protected developer configuration. Editing text never changes a Stripe amount.
   Ask the coordinator about payment changes; never test by completing a payment.

Volunteer role categories reference entries in the department Information List.
Renaming a department updates existing category labels. Update role references
before deleting a referenced department. New nested references currently require
developer help; a new card may instead use a Category label and blank Category Reference.

**Preview and publish:** unpublished records are omitted from all builds, including
Cloudflare previews. For rendered review, publish on an isolated review branch and
follow the existing authorized preview workflow, or ask for a local preview.
Cloudflare preview URLs are public. Publishing content does not itself release a
branch to production. Add navigation separately after review.

Before unpublishing, remove or update inbound page/navigation/footer links. Build
validation prevents broken references. Restore a page by publishing it again. Ask
a developer before changing an existing URL so its old address receives a redirect.
Recover mistakes through repository history with your coordinator; never regenerate
IDs or edit generated HTML.

Before onboarding editors, the coordinator must verify hosted New Entry/defaults,
all seven blocks, optional objects, media, repeated sections, visibility, reordering,
publish/restore and disabled delete/rename controls. See
[architecture, limitations and recovery](website-page-architecture.md).

### Informational pages and policies

Keep existing policy wording, ordered-list numbering, headings and bookmarks intact.
Use **Heading Level** to preserve nested sections. Do not change **Anchor** or
**Title Anchor** when changing a label: existing links depend on them. Markdown also
supports blockquotes (`> text`) and strikethrough (`~~text~~`). A numbered list can
start at its original number. Raw HTML is rejected.

Ask the designated PNSQC policy reviewer to approve the exact latest diff and preview
before a production maintainer releases a governance change. An editor checkbox is
not approval enforcement. Repository protections must be verified by the coordinator;
this migration does not change branch permissions or production settings.

Use **Image and Text → Gallery** for ordered photographs and captions. Each image
requires alternative text. For a downloadable resource, choose **File** from Documents
or enter a **URL**, but leave the other field empty. The existing 2025 author agreement
is intentionally preserved; changing its version requires editorial review.

Contact entries support email addresses and ordered postal-address lines. Card bodies
support Markdown; a formatted Body replaces the plain Description. Keep existing
presentation, section-number and pairing settings when editing copy. They select
developer-maintained layouts, not arbitrary CSS.

### Tables

Edit column labels and row cells, drag rows to reorder, or hide a row with **Visible**.
Columns have permanent IDs; each row must contain exactly one cell referencing each
column ID. Reordering columns moves their matching cells automatically. When adding
or removing a column, update the cells in every row, including hidden rows. Ask the
website team for help with structural column changes: the native nested editor does
not provide a verified column-reference picker. Do not regenerate IDs. Empty cell text
is allowed. Supply a heading, caption or accessible label; keep header settings intact.

Tables scroll within their own keyboard-focusable region on narrow screens. They do
not require the whole page to scroll horizontally.

### Conference references and recovery

Keep tokens such as `[[conference.year]]`, `[[conference.posterDeadline]]` and
`[[conference.dateRangeHyphen]]` when editing surrounding text. These read centralized
settings for the page's **Conference Year**. Author Resources uses the approved
October 12–14, 2026 dates. Do not advance a historical page's year during rollover.
Before changing the active year, the website team must archive the outgoing settings
in `content/conferences/<year>.json`; a missing archive deliberately fails the build.

If a preview fails, read the named page and validation error, restore the last working
field or record through repository history, and ask the coordinator for help. Do not
restore retired source HTML beside its JSON record: duplicate routes fail validation.
Never edit `dist/`. Hosted editor actions and Cloudflare preview review remain manual
acceptance checks; a local build is not a deployment.

### Proceedings, board membership and conference sponsors

Use **Website Pages** for these three pages. Keep their current paths. Drag blocks or entries to reorder them. Turn off **Visible** to keep a draft in the list. Use a new entry for each membership, even when the person also belongs to another group. Keep the permanent IDs that Pages CMS generates.

#### Add a proceedings document

1. Open **Proceedings** and expand **Document List**. Add an entry anywhere in the list.
2. Enter a title. Paste the public PDF URL, including an R2 link, or choose a file through **Managed document**. Use one destination per entry. Select **Documents** to upload a PDF, DOCX or PPTX.
3. Optionally supply a description, displayed filename and link text. Choose whether the link opens in a new tab.
4. Preview the list. The number counts visible documents in this block. The text after that number is editable. If the year range changes, update the page title, introduction and SEO fields too.
5. Move, hide or remove the YouTube **Call to Action** independently. Removing a document entry leaves its file in storage.

#### Change a group or biography

**Board & Organization** has a compact roster and a separate profiles block. Update both when membership changes. They have independent ordering and display names. Add another **People Cards** block for a committee. Its optional heading names the group. Use **roster** for a list or **profiles** for individual cards.

Enter a display name. Role, professional title, affiliation, photo, biography and destination are optional. Choose or upload a photo in **Images** and describe it in the alternative text. Select an existing biography to reuse its text, or enter Markdown in **Biography for this group**. Local text takes precedence. Clear it to use the referenced text again. Names, roles and photos stay local. Removing a membership leaves shared biographies and images intact.

#### Update the sponsor directory

Open **Sponsors** at `/conference/2026/sponsors/`. Edit the page header and the separate sponsorship **Call to Action**. Its optional text after the buttons contains the contact link. In the **Sponsors** block choose **directory** for multiple levels or **featured** for the Platinum panel.

For each directory level, copy its name from MeetingHand. The public heading can differ. Drag levels to reorder them or hide a level. Default size applies when MeetingHand supplies no usable size. Directory empty-state text accepts Markdown links. Keep sponsor logos, descriptions and destinations in MeetingHand. The sponsor source year is maintained by the website team.

Before publishing, preview mobile and desktop layouts in both themes. Check document links, portraits and sponsor detail dialogs. Check navigation before unpublishing a linked page.

## Existing content editors

Use Pages CMS to correct existing biographies, 2025 presentation text and website
social-preview defaults, edit website navigation, conference settings, conference tracks, the homepage and shared footer,
or upload images and documents. Your coordinator must
finish access setup before you start. Current conference schedules and speakers
are maintained in MeetingHand; ask the coordinator for those changes.

1. Open your Pages CMS invitation and sign in. Select the PNSQC website project and
   confirm the branch is `pages-cms-pilot`. If it is unavailable, contact the
   coordinator before editing.
2. Choose Conference — 2026 Track Descriptions, Footer, Homepage, Conference Settings, Website Settings, Speakers and author biographies, or Historical
   archives. Search for the name or presentation title and open it.
3. Make a small correction. Biography and abstract fields support normal formatting
   controls for paragraphs, bold text and links. Identifiers and author relationships
   cannot be changed. A blank biography needs text before you can save it.
4. For a social-preview image, choose an image and describe it in the alternative
   text field. Website defaults may be overridden by individual pages.
5. To upload, open Images or Documents and choose the appropriate existing folder.
   Use a descriptive, unique filename. Image uploads support JPG, JPEG, PNG, WEBP
   and GIF; documents support PDF, DOCX and PPTX. Use reasonably sized images and
   accessible documents. Uploading a document does not add a link to a page; send
   the coordinator its name and intended location.
6. Save. If a field shows an error, follow its message and try again. If a conflict
   appears, compare the versions and coordinate with the other editor before
   choosing. Ask for help if you are unsure which wording to retain.
7. Tell the coordinator what changed and which entry to review. They will provide
   a preview link, run checks and arrange approval. Saving to the pilot branch is
   not production publication. Several volunteers' saves may share one review.

Check the preview on your phone and desktop: text, images, links and layout should
look right. For archive changes, open the relevant speaker or presentation details.

New biographies/presentations, deleting records, changing relationships and changing
existing media filenames require the website team. If you make a mistake, tell the
coordinator the entry name and approximate save time. They can restore it through
GitHub history and a reviewed revert. Do not attempt to repair it by deleting files.

## Edit website navigation

Choose **Website Navigation** on `pages-cms-pilot`. Navigation changes affect
every page, so keep each save small and ask the coordinator to review it.

- **Rename or change a link:** expand the item and edit Menu label or Destination
  URL. Use a site path such as `/about/contact/`, or a full address such as
  `https://newsletter.pnsqc.org`. Keep the Permanent identifier unchanged.
- **Add an item:** use the list's add control. Choose Link, Dropdown or Call to
  action, and enter its label. A new identifier should appear automatically; ask
  the coordinator if it does not. Links and calls to action require a destination.
- **Create a dropdown:** choose Dropdown and add Child menu items. A dropdown can
  also have a destination, as About does. A child dropdown creates the third level;
  that final level cannot contain more dropdowns.
- **Reorder:** use the list's reorder controls. The saved order is the website order.
  Moving between different parents is not a verified drag operation. Recreate the
  item under the new parent and remove the old one, or ask the coordinator to move
  it while retaining its identifier. Move a large submenu with the coordinator.
- **Hide temporarily:** turn off Show this item. Its children are hidden too.
  A hidden dropdown can be empty. A visible dropdown needs a visible child.
  Always use safe URLs, including for hidden items.
- **Remove:** remove the item from its list. Removing a dropdown also removes its
  children. This removes navigation links, not the destination pages.
- **External links:** turn on External link for an `http://` or `https://` address.
  Open in a new tab is a separate option. Leave External link off for site paths.
- **Calls to action:** choose Call to action and the Gold style. Other items ignore
  the style field. Do not paste HTML, scripts or CSS into any field.

Save and tell the coordinator what changed. Some errors appear immediately in the
editor; others are found when the preview builds. Errors identify the item, for
example “dropdowns need at least one child” or “internal destination does not
exist.” Correct the item and save again. If a build fails, the previous preview may
still be visible, so confirm that the coordinator's preview is for your latest save.

Before requesting approval, check the preview on a desktop and phone. Open each
changed menu, follow its links, switch themes, and try the keyboard. Tab reaches
controls; Enter activates links/buttons; ArrowDown opens a dropdown; Escape closes
it and returns focus. About has a separate expansion button on mobile.

Saving on the pilot branch does not publish to production. The coordinator runs
checks and arranges a reviewed merge. If you make a mistake, send the item name
and save time; the website team can restore the earlier version through GitHub.
Do not delete the navigation file or regenerate permanent identifiers to recover.

## Conference Settings and Homepage

For the shared footer editor, see **Footer** below.

Choose **Conference Settings** to change shared conference facts. Dates use
`YYYY-MM-DD`; countdown deadlines also include a time and offset, for example
`2026-06-30T23:59:59-07:00`. Keep countdown stages in chronological order.
Advance sales can start in a previous year. The timer may target another date.
When the timer is off you can omit its stages and labels. Before clearing a
deadline or vendor address, remove references from visible content and enabled
countdown stages. Ask the website team to check any references in templates.
Changes flow into
the homepage and the corresponding registration, poster, CFP and track notices.

Status fields describe editorial intent. They do not open or close MeetingHand,
hide promotional sections, or automatically rewrite notices. Review those together.
The theme is currently blank and does not introduce a new homepage banner.
Do not change the conference year alone: ask the coordinator to prepare routes,
navigation, integration mappings and historical preservation first.

Choose **Homepage** to edit section copy, images, alt text, buttons, cards and
benefits. Hero, Explore and Poster are exclusive to Homepage. Repeat or move them
freely. The first visible Hero supplies the main heading and countdown. Other Heroes
use secondary headings. Add any number of buttons, or leave the list empty.
Images on Heroes are optional. Describe any image you add.

Both editors offer Document List, People Cards, Rich Text, Call to Action, Card Grid, Information List, Image and
Text, Table, Payment Links, Recent Events, Sponsors and Newsletter. For text alone,
choose Rich Text and leave links empty. Use Payment Links for approved payment
destinations. Show at most one Recent Events and one Sponsors widget per page.
Newsletter forms can repeat. Drag blocks to change their order, use visibility to
hide or restore them, and check incoming links before deleting a block. Review
long lists on mobile.

Use **Show this section** to hide a promotion without losing its content. Countdown
visibility is under Conference Settings. A hidden sponsor section stays hidden even
when MeetingHand has sponsors; a visible one can remain hidden until data is available.

Keep shared references such as `{conference.year}` and `{conference.posterDeadline}`
intact. They show the value from Conference Settings when built. Enter plain text,
not HTML. Select images from Images and describe them in the alternative-text field.
Cards can be added, removed, hidden or reordered and use approved styles. Permanent
identifiers must not be changed.

Before hiding Recent Events, remove or hide the navigation link to `/#recent-events`
with the coordinator. Otherwise validation will report a missing anchor. Recreating
a section must restore the same supported section type; integration IDs are provided
by the template. If switching types leaves unsupported old fields, remove the block
and add the correct type instead.

After saving, ask the coordinator for the Cloudflare preview for that exact save.
Review the homepage on phone and desktop in both themes, follow links, try the event
modal and verify sponsor/newsletter behavior. Check affected conference pages too.
Do not submit a real newsletter subscription merely to test layout. If the build
fails, the preview may still display an older successful version; correct the field
named by the build error or ask the coordinator to restore the last good JSON.

Known exception: Author Resources still lists October 13–15 while the other main
conference dates are October 12–14. This discrepancy is awaiting a separate content
decision. Do not change the shared dates to compensate. Hosted block editing and
merge behavior must be verified by the coordinator before volunteer rollout.

## Footer

Choose **Footer** on `pages-cms-pilot`. This changes the shared footer on
every page. It has four columns: PNSQC identity and mission, Conference links,
Get Involved, and About. The layout is four columns at 1024px and wider, and two
on phones and tablets. Hidden columns leave no reserved slots.
Social media, Newsletter, and Copyright each occupy a separate full-width row below.

- Select the logo from Images, supply meaningful alternative text and set its
  destination (initially the homepage). Mission text supports line breaks.
- Edit the Conference heading's words after the year, such as “Conference”. The
  year comes automatically from Conference Settings; do not type a year here.
- Add, remove or reorder links within a column. Use **Show this item** to hide
  a link or an entire column. Every new link needs a label, destination and visibility
  condition. Choose a shared destination to follow the URL maintained in Navigation,
  leaving the URL field empty. Footer labels and visibility stay independent.
  To set a different destination, choose **Custom URL** and enter an existing site
  path or full HTTPS URL. Drag list entries to change their order.
- **Show when** normally stays **Always**. The poster link initially follows
  the poster status in Conference Settings: **open** or **promoted** shows it,
  **closed** or **unspecified** hides it. Turning off **Show this item** always
  hides the link. Deadlines do not change visibility automatically. Keep
  `{conference.posterUrl}` as its destination to follow the shared poster URL.
- Social links can be reordered, hidden, removed or added using the supported
  LinkedIn, YouTube, Meetup, Slack and Substack icons. Edit their accessible label
  and URL; the separate display label appears as an icon tooltip. Open-in-new-tab is optional; existing links initially use the same tab.
- **Newsletter / Substack** is one component. Its visibility
  controls both copy and form together. Edit its heading, description, email label,
  placeholder, button, attribution and success/failure messages. The success message
  should say the request was sent or ask the reader to check their email; it cannot
  confirm that Substack accepted a subscription. Provider and publication URL are read-only:
  ask the website team to change the integration. Hiding the footer newsletter does
  not hide the homepage newsletter. The subscription script continues to support both.
- Copyright year, organization and rights text are editable. Copyright year is
  independent of the conference year; it is initially 2026 and does not auto-advance.

Permanent IDs are managed automatically. Do not paste HTML, SVG or scripts into
fields. Footer groups may be omitted. Mission, newsletter description, placeholder
and attribution are optional. If a build fails, correct the
field named in the error. If a shared navigation destination was removed, select
another destination or use Custom URL. Alternatively, ask the coordinator to restore the last good `footer.json`
from Git history; do not delete the file or edit generated `dist/` output.

Review the preview for your exact save on `/`, `/about/contact/` and a conference
page. Check both themes, narrow phone widths, link destinations and keyboard focus.
Newsletter testing should use the automated mock; do not create real subscriptions
as a layout check. Hosted CMS field/list round-trip verification remains a coordinator
task before volunteer rollout. A failed build can leave an older preview visible.

## Conference track descriptions

Choose **Conference — 2026 Track Descriptions** on `pages-cms-pilot`. Each entry
is a separate file in `content/tracks/2026/`; the list shows readable track names.

1. Choose **New Entry**, supply the name, card description and style. Pages CMS
   generates the permanent ID and filename. Leave both unchanged. The card works
   on its own. **Read More** appears when the expanded description has visible
   content.
2. Edit **Card topic tags** for short labels on the card. Under **Expanded
   description**, add any of the following blocks in the order you want.
   Drag to reorder, toggle **Visible** to hide or restore, or remove a block.
   You can repeat any of these blocks.

   | Block | How to use it |
   | --- | --- |
   | Rich Text | Use prose for the intended audience and description. Separate paragraphs with a blank line. Markdown emphasis and links are supported. |
   | Information List | Use **bullets** for topics or example titles. Each item has a label and its own visibility control. |
   | Image and Text | Choose an image, provide meaningful alternative text and add optional explanatory copy. |
   | Call to Action | Enter a heading and any supporting copy. Add buttons only when you need them. |
   | Table | Add columns and corresponding cells. Supply a heading, caption or accessible label. Check horizontal scrolling on a phone. |
   | Card Grid | Add cards with their own titles. Use a panel layout for examples without links. |

   Use the default heading level for a section. The dialog adjusts it below the
   track title. Use the conference year's actual dates and links so historical
   descriptions remain accurate. Do not use active conference placeholders or HTML.
   When removing a list entry, first update any cards that use it as a category.
3. Leave the chair empty or turn **Show chair** off if none is assigned. To assign
   one later, turn it on and select an existing biography, or enter a display name.
   A display-name override takes precedence over the biography's name. A title or
   affiliation is optional. Selecting a biography does not show its biography text.
4. Select or upload a photograph using the Images library, then supply meaningful
   alternative text. A chair can be shown without a photograph. To remove a photo,
   clear its alternative text too. Tools & Productivity initially has no chair.
5. Change **Display order** to reorder tracks: smaller numbers come first. Use
   numbers such as 10, 20 and 30. Equal numbers use permanent IDs to break the tie;
   choose different numbers when the exact order matters.
6. Turn **Show this track** off to hide both its card and expanded description.
   Turn it back on to restore it. Other presentations and biographies are unaffected.
7. Delete only unreferenced tracks. The original four have paper-presenter
   relationships and should normally be hidden instead. CMS allows Delete, but
   the build rejects removal of a referenced track. Ask the website team to migrate
   those relationships before retiring the entry permanently.

Renaming a displayed title does not change its ID or the external MeetingHand topic
used by presenter listings. Coordinate changes to those external names separately.
Adding a new track does not create a new MeetingHand topic or presenter group.

Use the Cloudflare preview for the exact CMS save. Check
`/conference/2026/tracks/` on phone and desktop, both themes, the topic order,
chair photographs and all Read More dialogs. Confirm keyboard opening, scrolling,
Escape and focus return. A new fifth or sixth track should appear automatically.
If everything is hidden, the page shows that descriptions will be announced soon.

If a preview build fails, correct the field identified in its error. For an
accidental deletion, ask the coordinator to restore the original file from Git
history with its original ID; then hide it if needed. Do not recreate a referenced
track with a new ID. An older preview may remain visible after a failed build.

For a future conference, ask the website team to add that year's collection and
page. Never move or overwrite the 2026 records. The year comes from the folder and
page route, not the active conference setting. Page introductions, announcements
and SEO text remain separate from the track entries and require a separate edit.
