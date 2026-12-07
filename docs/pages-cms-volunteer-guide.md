# PNSQC volunteer content editing

Use Pages CMS to correct existing biographies, 2025 presentation text and website
social-preview defaults, edit website navigation, conference settings, the homepage and shared footer,
or upload images and documents. Your coordinator must
finish access setup before you start. Current conference schedules and speakers
are maintained in MeetingHand; ask the coordinator for those changes.

1. Open your Pages CMS invitation and sign in. Select the PNSQC website project and
   confirm the branch is `pages-cms-pilot`. If it is unavailable, contact the
   coordinator before editing.
2. Choose Footer, Homepage, Conference Settings, Website Settings, Speakers and author biographies, or Historical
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
  Hidden entries must still be valid. Hide the parent if all of its children are
  hidden; do not leave a visible dropdown with nothing to show.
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
The countdown's final target must use the conference start date. Changes flow into
the homepage and the corresponding registration, poster, CFP and track notices.

Status fields describe editorial intent. They do not open or close MeetingHand,
hide promotional sections, or automatically rewrite notices. Review those together.
The theme is currently blank and does not introduce a new homepage banner.
Do not change the conference year alone: ask the coordinator to prepare routes,
navigation, integration mappings and historical preservation first.

Choose **Homepage** to edit section copy, images, alt text, buttons, cards and
benefits. Keep the Hero visible and first. Other supported section types can be
added when absent, removed, hidden or reordered. Only one of each type is allowed.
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
fields. Hidden entries still need valid content. If a build fails, correct the
field named in the error. If a shared navigation destination was removed, select
another destination or use Custom URL. Alternatively, ask the coordinator to restore the last good `footer.json`
from Git history; do not delete the file or edit generated `dist/` output.

Review the preview for your exact save on `/`, `/about/contact/` and a conference
page. Check both themes, narrow phone widths, link destinations and keyboard focus.
Newsletter testing should use the automated mock; do not create real subscriptions
as a layout check. Hosted CMS field/list round-trip verification remains a coordinator
task before volunteer rollout. A failed build can leave an older preview visible.
