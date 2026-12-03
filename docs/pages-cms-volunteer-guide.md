# PNSQC volunteer content editing

Use Pages CMS to correct existing biographies, 2025 presentation text and website
social-preview defaults, edit website navigation, or upload images and documents. Your coordinator must
finish access setup before you start. Current conference schedules and speakers
are maintained in MeetingHand; ask the coordinator for those changes.

1. Open your Pages CMS invitation and sign in. Select the PNSQC website project and
   confirm the branch is `pages-cms-pilot`. If it is unavailable, contact the
   coordinator before editing.
2. Choose Website Settings, Speakers and author biographies, or Historical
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
