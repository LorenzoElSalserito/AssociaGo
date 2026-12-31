# Changelog

All notable changes to AssociaGo, newest first.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.28] - 2026-12-30

- Added: AI assistants. Claude Code, Claude Desktop, Codex, Gemini CLI and other assistants that use MCP can read the association's data, add deadlines and prepare drafts, from this computer only. The feature is off until an administrator turns it on in Settings › AI assistants; names, contacts and free texts need a second consent, and tax codes, medical certificates, personal data requests and single transactions are never available. Each user creates their own connections, chooses what an assistant can read or create and for how long, and can revoke them at any time. Events and messages created by an assistant are drafts to check, a deadline is added at once, and every request appears in the audit log.
- Added: Events can be kept as drafts: the state is in the event form and in the list.
- Added: The audit log can be filtered by the changes to the local network of the Suite.
- Fixed: On some computers the start-up screen could stay open over the main window.
- Changed: The Linux packages follow the current rules of Debian, Ubuntu and Red Hat. The `.deb` names every library it needs and lets AssociaGo start on Ubuntu 24.04 and later, the AppImage no longer needs the FUSE 2 library, the `.rpm` is now a package of its own that no longer needs Perl and names its licence, and software centres show a description in eight languages.
- Changed: The program is called `associago` instead of `associago-desktop` on Linux and Windows, and so are its command and its packages on Linux. The new package takes the place of the installed one; settings and data stay where they are. An icon pinned to the panel or taskbar has to be pinned again. On a Fedora without Perl, the update from 0.2.27 can still end with an error from that version's own removal script: the new version is installed all the same, and works.
- Fixed: Removing the `.rpm` could leave the `associago-desktop` command behind, pointing nowhere.
- Fixed: Editing an assembly and saving it moved its time back by one or two hours, and an event that ends after midnight lost a day. Days and hours now stay as you wrote them.
- Fixed: When a list, a detail or a form cannot be read, AssociaGo says so and offers to try again. Before, the list looked empty and the form opened blank, so saving it could erase the record.
- Fixed: A medical certificate that could not be recorded with a member is reported. The same goes for an entry of the association's registry.
- Fixed: Deleting the image of a signature asks first.
- Fixed: Closing a form you have written in asks before losing it. Before, a click outside the window, Esc or the X threw it away at once. The same question comes when you leave a page or a tab of Settings with something written and not saved, from the menu, the command search or a link of LibrePM.
- Fixed: Settings no longer opens with an error for those who are not administrators, and the association's logo appears for them too. Backup and copies elsewhere, which only an administrator can use, are shown only to them.
- Fixed: What you are writing in the association's profile or in the database settings stays when you open another tab of Settings and come back.
- Fixed: Saving a signature, or its image, no longer clears the name you are typing in another one.
- Fixed: With a MariaDB database, notes and descriptions can be longer than 255 characters, as they are with the local one.
- Fixed: The Dutch and Spanish texts speak to you in one way throughout.
- Changed: In a narrower window the wide tables, such as members, members register, users and audit log, become cards, so the last columns and the commands stay in view.
- Changed: In Settings › Registry each field has its label above it, the fields wrap when space runs out, and an empty list says so.
- Changed: The audit log names the changed fields in words, in your language.
- Fixed: Categories of activities, types of events and the result of a CSV import were shown as codes in some places, and some dates did not follow your language.
- Fixed: A long association name no longer runs out of its box on the sign-in page or pushes the profile menu out of the window, and each association there can be opened and removed from the keyboard as two separate buttons.
- Fixed: Tables no longer show a needless vertical scrollbar, and the arrow no longer covers the text in small menus.
- Fixed: A table wider than its place can be scrolled from the keyboard. In the audit log the last column stays in view.
- Fixed: In Finances, in the manual and in the page of an activity, texts and buttons no longer overflow or break in the middle of a word.
- Changed: Notices and secondary panels use the colours of AssociaGo in both themes. In the dark theme some were grey.
- Fixed: The manual shows keys such as Ctrl+K as keys. Before, the tags around them were written out.
- Fixed: Empty checkboxes and switches have a clearly visible edge, in the light and in the dark theme.
- Fixed: Screen readers announce the name of every window and headings follow one another in order. The smallest texts are larger, and chart legends have more contrast.

## [0.2.27] - 2026-12-21

- Changed: The version number moves from 0.2.14 to 0.2.27 to line up with LibrePM, its sibling application; no versions were left out.
- Added: Personal accounts with roles. Everyone signs in to an association with their own username and password, and the role decides what they can change: administrator, president, secretary, treasurer, operator, auditor or read-only. Administrators add people in Settings › Users with a provisional password, which the person replaces at the first sign-in; they can change roles, reset passwords and deactivate accounts, and at least one active administrator always remains. Every operation is checked against the role, and the auditor and read-only roles can consult data but not change it.
- Added: My account, in the profile menu and in Settings, shows your name, username and role, and lets you change your password.
- Changed: When upgrading, an association that used the single shared password asks, at the first sign-in with that password, to create a personal administrator account; from then on the old password no longer opens it. The association's data stays as it is.
- Changed: The audit log has a "Who" column naming the person who made each change, and also records sign-ins, sign-outs, failed attempts and account changes. A session ends after 30 minutes without activity, "Keep me logged in" lasts 30 days and is cancelled by signing out or changing the password, and after five wrong passwords in a row the next attempt waits 30 seconds, doubling with each further error up to 15 minutes.
- Changed: Password recovery with the association's fiscal code now chooses which administrator's password to reset. New passwords need at least 10 characters.
- Added: Automatic backup in Settings › General: a copy of the database every day or every week, keeping the number of copies you choose. It is on by default for the local database (daily, 7 copies) and off for a MariaDB server. Manual backups and those taken before an upgrade are never deleted.
- Added: Register of requests about personal data in Settings › Registry: access, rectification, erasure, restriction, portability and objection, with the one-month reply deadline, a single extension with its reason, and the outcome. Requests are closed, never deleted, and every change appears in the audit log under Privacy.
- Added: Remote copy in Settings › General: backups and exported documents are also copied to your own WebDAV server (Nextcloud, ownCloud, a NAS, pCloud, Koofr, kDrive and other WebDAV services, with ready-made addresses) or to a folder kept in sync by a cloud desktop app (Google Drive, OneDrive, Dropbox, iCloud Drive and others). Each file gets a `.sha256` fingerprint next to it, existing files are never overwritten, the server keeps as many automatic copies as the computer, and a self-signed server certificate can be trusted after checking its fingerprint. The password is stored encrypted and never shown.
- Added: Retention of personal data in Settings › Registry: people who no longer have any relationship with an association are listed 15 years after it ended (leaving, membership expiry or last registration for an activity or event), and are anonymized only when you confirm. Names become a code such as ANON-000042; tax code, contact details, address, birth data and medical certificates are deleted; event guests lose their name and email. The members register, accounting entries and the audit log stay as they are, an anonymized record can no longer be edited, and it is left out of member exports.
- Added: An accepted erasure request can be fulfilled at once with "Anonymize now", for a person whose memberships have all ended. The request is closed as answered, the person is anonymized as after the retention period, and the members register keeps the name, as the law requires. Only administrators and the president can do it.
- Added: Settings › Suite connects the association to LibrePM on the same computer. A guided setup pairs the two apps with a one-time code typed in either of them, then reads what LibrePM already holds and proposes each record in Complete the data: link it to a person of the registry or keep it as a LibrePM reference. Nothing is merged on its own. Only codes, names and states travel between the apps, never tax codes, contact details or health data; each app keeps working on its own, and the pairing can be removed at any time.
- Added: The connection with LibrePM also works across the local network, for LibrePM on another computer of the same office. An administrator turns it on in Settings › Suite › Local network, choosing this computer's address; it stays off until then. On that network AssociaGo answers only the other app, over an encrypted connection, and each app recognizes the other by a certificate fingerprint that you compare on both screens when pairing. Only private network addresses are accepted. The certificate lasts five years, the panel warns a month before it expires, and a new certificate ends the pairings made with the old one.
- Removed: The installed backend no longer includes the API explorer page, which was meant for development only.
- Fixed: Error messages appear in the interface language in every module. Situations that used to show an English technical sentence or a generic internal error, such as a record that no longer exists, a fiscal year already closed or a missing date of birth, now explain what happened. When a technical text helps support, it stays folded under "Technical details" in the message.
- Fixed: The members register no longer fails to open when a member was born before 1970.
- Changed: The installed app takes about 75 MB less disk space: libraries already compiled into the interface are no longer copied a second time. Their licenses are now collected in `licenses/THIRD_PARTY_NOTICES.txt` in the installation folder.
- Added: The Linux packages built online now include the `.rpm` package, alongside the AppImage and `.deb`.
- Changed: PDFs now use Outfit, the same font as the app, embedded in the file, so names and texts keep all their letters, such as the Polish Ł or the Czech ř, instead of losing their accents. Greek and Cyrillic letters, which Outfit does not have, use the embedded Noto Sans. Characters neither font can draw, such as Chinese or Japanese, still appear as "?".
- Removed: The macOS package is for Macs with Apple silicon (M1 or later) only. The separate package for Intel Macs is no longer provided, because the Java runtime inside it does not run on Intel processors.
- Fixed: On macOS the app is installed as `AssociaGo.app`, the name used in the installation instructions, instead of `associago-desktop.app`; LibrePM can now find it. After updating, delete the old `associago-desktop` from Applications: your data stays where it is.

## [0.2.14] - 2026-12-12

- Added: Every PDF and Excel file the app produces gets a document number, shown with the date and time it was made: in the footer of PDFs and on the Notice sheet of Excel files. Settings › Audit log lists the exported documents, and Check a file tells whether a file is identical to one the association exported; the file never leaves the computer.
- Changed: The footer of every PDF has the same layout: the association's details, the page number, the reminder to check the document before sending it, and the document's number and generation time.
- Changed: Downloaded files are named after their type, detail, date and time, in the language of the document (for example `receipt_42_20261212_213005.pdf`), instead of fixed Italian names.
- Security: Receipts, membership cards, reports, minutes, annual accounts and certificates are produced only for records of the active association.

## [0.2.13] - 2026-12-12

- Changed: The version number moves from 0.2.12 to 0.2.13 to stay in step with LibrePM, its sibling application.
- Added: Every certificate carries a verification code, printed on it and in its QR code. In the Issued tab, enter a certificate's number and code to see whether it is valid, whom it was made out to and which association issued it, or whether it was withdrawn or replaced. Certificates issued with earlier versions get their code the next time their PDF is downloaded.
- Added: An issued certificate can be withdrawn or replaced, always with a reason. It stays in the register with its status (valid, withdrawn or replaced), and its PDF shows a red notice with the date and the reason, or the number of the certificate that replaced it. Replacing issues a new certificate, with a new number, for the same person.
- Added: Certificate templates can set a minimum attendance. Certificates issued for an activity go only to participants who attended at least that share of its recorded sessions; before issuing them, a summary shows who reaches the minimum and who would be left out.
- Changed: The list of issued certificates shows each certificate's status, and its number opens the certificate's details.

## [0.2.12] - 2026-12-12

- Changed: The version number moves from 0.2.11 to 0.2.12 to stay in step with LibrePM, its sibling application.
- Added: Each member's record has a Consents section: record what the person agreed to (informational emails, data processing for membership, photos and videos, sharing data with third parties), on which lawful basis and until when, and withdraw a consent with a confirmation. Withdrawn and expired consents stay in the history.
- Added: Excel (.xlsx) copies of the members register, the year's movements and each activity's register (participants and attendance). Dates and amounts are real date and number cells, ready to sort, filter and add up; the last sheet names the association, when the file was made and the reminder to check the document.
- Changed: Each message states its purpose. Institutional messages (convocations, dues, deadlines) reach every member; informational or promotional messages reach only people with a valid consent to informational emails. The others are listed as left out, consent is checked again when the message is sent, and the email ends with a line explaining why the person receives it.
- Changed: The app starts faster: each section (finance charts, user guide, lists and forms) loads the first time it is opened instead of at startup.
- Changed: The app takes about 15 MB less disk space: a spreadsheet library that was included but never used has been removed.
- Fixed: After resolving the recipients of a draft, the Send button is enabled right away instead of after reopening the message.
- Fixed: Red buttons for removing or withdrawing (delete, withdraw consent, restore a backup) are easy to read in the dark theme too.

## [0.2.11] - 2026-12-12

- Changed: The version number moves from 0.2.9 to 0.2.11 to stay in step with LibrePM, its sibling application; no versions were left out.
- Security: Creating a record (a person, coupon, membership, participant, motion, vote, shift and similar) always creates a new one. Before, a request that carried the number of an existing record overwrote it, even one belonging to another association.
- Added: Every package comes with a SHA256SUMS file to check that the download is intact (`sha256sum -c`), and with software bills of materials (CycloneDX) that list the components of the app and of its backend.
- Added: Dutch, Polish and Portuguese (Portugal). The interface, the user guide, the startup messages and the PDF documents are available in all eight languages, and dates, numbers and amounts follow each language's conventions.
- Changed: Messages, message templates and certificate templates are written with formatting buttons (heading, bold, italic, lists, links and clear formatting) instead of typing HTML. **Insert field** lists the fields that are filled in automatically, links accept only web and e-mail addresses, pasted text arrives without formatting, and every button can be reached from the keyboard.
- Changed: In small windows or at high zoom, wide lists (members, activities, events, assemblies, inventory, volunteers and others) show one card per row with each value under its column name, instead of a table that scrolls sideways. Sorting stays available above the cards.
- Changed: The search field of each list grows with the window, and the buttons next to it move to a new line when space runs out. Pages share the same widths, so their edges no longer shift between sections.
- Changed: On the sign-in screen, the row of language buttons is replaced by a single button showing a globe and the code of the language in use. It opens a menu that lists each language under its own name and can be used with the keyboard.
- Changed: Finance transactions, issued certificates, messages and an event's participants are now sortable, paged lists like the other lists. Transactions, certificates and messages show the newest first, and a transaction's description opens it for editing.
- Fixed: The user guide describes the current confirmation dialogs: deleting a certificate template, budget, budget line, financial statement or association registry entry always asks first, and deleting an approved financial statement also asks you to type its year.
- Fixed: A message in the communications list can now be opened with the keyboard, not only with a mouse click.
- Fixed: An inventory item's page shows its condition as a word in your language (for example "Good") instead of a code such as "GOOD".

## [0.2.9] - 2026-12-12

- Changed: Optimizations across the application. The version number moves from 0.2.7 to 0.2.9 to line up with LibrePM, its sibling application; no versions were left out.
- Added: When LibrePM is installed on the same computer, an "Open LibrePM" button appears in the sidebar under the association name. It disappears again once LibrePM is uninstalled.
- Added: AssociaGo opens `associago://` links from LibrePM and other programs: the installed app brings its window forward and, after sign-in, opens the member, event or section the link names.
- Changed: The lists of members, volunteers, attendance, activities, events, assemblies, inventory and coupons, and the members register, can be sorted by clicking a column heading and are split into pages of 25, 50 or 100 rows. Members are sorted by surname, the register by number, events, assemblies and attendance newest first, and the order and page stay when you come back from a record.
- Changed: In those lists the name is a button that opens the record, so it can be reached and opened with the keyboard.
- Fixed: The "Yes" and "No" buttons when recovering access to an association were written in capital letters in some languages.

## [0.2.7] - 2026-12-11

- Changed: Optimizations across the application. The version number moves from 0.2.4 to 0.2.7 to line up with LibrePM, its sibling application; no versions were left out.
- Added: The manual explains how to install and update AssociaGo on Windows, macOS and Linux, including how to open the Windows and macOS packages, which are not digitally signed yet.
- Added: The date filters in Finances and in the activity log have "This month", "Current financial year" and "Previous financial year" buttons.
- Added: If the database upgrade of a new version fails at startup, a window explains that your data were not changed and offers to restore the copy taken before the upgrade, open the logs folder, export diagnostics with e-mail addresses, tax codes, IBANs and numbers removed, or quit.
- Fixed: Exporting the database could occasionally fail with a server error.
- Fixed: Starting a new version several times after its database upgrade failed no longer deletes the copy taken before the first attempt.
- Fixed: If restoring the copy taken before an upgrade is interrupted, the database is left as it was instead of half-written.
- Fixed: The upgrade failure window also appears when the upgrade stops for lack of memory or a similar system error.
- Changed: On Linux and macOS, database backups can be read only by your user account.
- Changed: A new, more formal look: a dark navy sidebar with a gold mark on the current page, calmer neutral backgrounds and stronger text contrast in both themes. Main and secondary texts and links now reach the highest contrast level recommended by the accessibility guidelines.
- Changed: The top bar shows where you are (association and section) above the page title, and each page shows its title once, in the top bar, instead of repeating it in the page. The bar gains a light shadow when you scroll the page.
- Changed: In narrow windows, or with a large interface zoom, the sidebar shows icons only (with their names as tooltips) and, in the narrowest windows, stays as icons while the button at its bottom opens it in full over the page; Esc or a click outside closes it. You can move between sidebar items with the arrow keys, Home and End.
- Added: Settings › General has a "Density" choice: "Compact" (the default) shows more rows in tables, "Comfortable" leaves more space between them.
- Changed: The members register shows register numbers in a uniform four-digit format (for example "0042"), with the full reference as a tooltip.
- Added: Every entry in Finances shows its number in a "No." column, and the payment receipt shows the same reference (for example "Entry no. 187"), so a receipt can always be traced back to its entry.
- Changed: Settings and the user manual use the same page width as the other pages, and Settings no longer repeats its title inside the page.
- Changed: Page actions stay on one row with the main action first; in a narrow window the others move into a "More actions" menu instead of wrapping.
- Added: The sidebar shows the association you are working on, with "Switch association" when more than one is used on the computer.
- Changed: Figures on the Finances, activity and event pages are no longer marked as headings, so screen readers announce a cleaner page outline.
- Added: In the members, activities, events, inventory, volunteers and assemblies lists, a search shows how many rows remain (for example "3 of 12"), and a search that finds nothing offers "Clear filters".
- Changed: Loading lists is announced to screen readers.
- Changed: On the activities and events pages, the add button and the coupons button sit together on the page's action row.
- Changed: The startup window is larger, with a bigger logo, name and status text; the logo sits on a small white tile there, in the sidebar and on the sign-in screen, so its colors stand out on the dark blue; it uses the application's navy colors and stops its loading animation when the system asks for reduced motion.
- Changed: The main window opens at 1280 × 720, or smaller to fit the screen without the taskbar, so it never opens partly off-screen on a 720p display.
- Changed: The sign-in screen has a new look: a dark blue background with a centered white card, the logo above the name, associations listed as rows you can click, and the languages shown as buttons instead of a drop-down list.
- Changed: Dialog windows have a larger title on a lightly tinted header.
- Changed: Logs are kept for 30 days (desktop and server logs alike), since they may contain personal data.
- Changed: The interface zoom offers 25%, 50%, 75%, 100%, 125%, 150% and 200%; 175% is no longer offered, and a saved 175% returns to 100%.
- Added: On very small screens, or with a large zoom, the window shows scrollbars instead of cutting the application off, and it can be made smaller than before.
- Added: A "Support AssociaGo" button at the bottom of the sidebar opens the donation invitation whenever you like; the occasional automatic invitation is unchanged.
- Changed: Coupons and Inventory are now in the Administration group of the sidebar, and coupons are managed in one place only: the Activities and Events pages no longer have a Coupons tab but a Coupons button. On the page of an activity or an event, "Applicable coupons" lists only the coupons that apply to it.
- Changed: Activities, Events, Finances and Register have their own icons in the sidebar, and Coupons shows a ticket.
- Changed: AssociaGo uses the Outfit typeface, included in the app, so texts look the same on Windows, macOS and Linux and work without an internet connection; body text is slightly larger and easier to read.
- Changed: Forms tell you what they need. Required fields are marked with an asterisk and every form explains it ("Fields marked * are required"). If you save a form with errors, a list of the fields to fix appears at the top, each with a link to the field, and a message under each field says what to enter, including limits such as minimum, maximum or number of decimals. Fields are checked when you leave them, never while you type, and a corrected error disappears as you type. This applies to every form, including assemblies, attendance, ending a membership, inventory, volunteers and the first-run setup, which no longer show the operating system's pop-up messages.
- Changed: Confirmations and messages appear inside the app instead of system dialogs. Every confirmation says what you are about to do and to what (for example "Delete the event “Summer party”?") and its button names the action; for deletions the highlighted button is "Cancel", so pressing Enter never deletes by mistake. Deleting an approved budget requires typing its year, and sending a communication to everyone requires typing the number of recipients. Results appear as notifications in the bottom-right corner: success notices close by themselves, errors stay until you close them and are never covered by other notices.
- Changed: Windows for adding or editing say what you are doing ("New member", "Edit event", "Add shift") instead of a generic "Edit item".
- Changed: Italian, Spanish and French texts, including the manual, capitalize only the first word ("Salva configurazione", not "Salva Configurazione"); English now has every text available in the other languages.
- Changed: Calmer, consistent animations: windows and menus open with the same timing throughout the app, sign-in and first run are quicker, and nothing moves continuously in the background. With "reduce motion" enabled in the system nothing slides: only short fades remain.
- Changed: App Info and Settings show the same notice in a neutral style: "AssociaGo can make mistakes: always check documents before forwarding them."
- Changed: German texts address you consistently with the formal "Sie".
- Changed: The same terms are used in the app, the manual and the PDF documents: Italian says "movimento" and "bilancio consuntivo", German "Buchung", "Bescheinigung" and "Ehrenamtliche", Spanish "movimiento" and "cuentas anuales", French "opération", "attestation" and "comptes annuels".
- Changed: Date fields show the expected format in the chosen language under the field (for example "Format: dd/mm/yyyy"), and error messages write dates the same way instead of "2026-01-01".
- Changed: The Finances page has the same title as its sidebar item, and the dashboard figures are no longer announced as headings by screen readers; their size no longer changes with the window width.
- Changed: The macOS download comes as two files, one for Macs with Apple silicon (`arm64`) and one for Intel Macs (`x64`), instead of a single file name for both.
- Changed: States such as active, expired, on loan, paid or sent have the same color on every page, with an icon next to the label, so a color always means the same thing; an item on loan, for example, is no longer shown like a warning.
- Fixed: A click on "Save" right after editing a field is no longer lost because the form moved under the pointer.
- Fixed: Entries in the association register (premises, documents, deadlines) can no longer be deleted with a single click: a confirmation is required, and a failed deletion is reported.
- Fixed: Euro amounts have the same format on every page and follow the chosen language ("1.234,50 €" in Italian, "€1,234.50" in English), always with two decimals and a true minus sign for expenses; amount icons show the euro instead of the dollar.
- Fixed: Date fields and the calendar follow the language chosen in the app instead of the system language, from the next start after changing it.
- Fixed: The profile menu, the App Info window and the command palette work with the keyboard and with screen readers: arrows, Home, End and Esc in the menu, the selected command is announced, and shortcut hints are shown in the interface language. "Find a function" announces its Ctrl/⌘ K shortcut.
- Fixed: Every form field is linked to its label (clicking the label moves to the field, and screen readers read it) and error messages are linked to the field they concern.
- Fixed: Icon-only buttons (Back, Edit, Delete, Download PDF and similar) have a name read by screen readers, a tooltip and a click area of at least 32 pixels; the show-password buttons say whether the password is visible, and the sidebar button shows the same text that screen readers read.
- Fixed: The window and the splash screen declare the interface language and update it when you change it, so screen readers pronounce texts in the right language.
- Fixed: Warning texts, such as expiring medical certificates, use a color that is readable in both light and dark theme instead of a low-contrast yellow; the next event date, secondary buttons and active template tabs are easier to read too.
- Fixed: When you close AssociaGo, its internal service shuts down cleanly and the app waits for the database to be closed before exiting, on Windows too; if the service does not respond within a few seconds it is stopped anyway.
- Fixed: If AssociaGo closes unexpectedly, its internal service notices and stops by itself instead of staying in the background with the database open.
- Fixed: Choosing a page in the sidebar or in "Find a function" always opens it from the start, even when it is already open, so a filtered list does not stay filtered.
- Fixed: The events list and the assembly pages show the state in the chosen language instead of codes such as "PLANNED" or "CALLED", and the certificate template preview shows the orientation in the chosen language.
- Fixed: In the dark theme the certificate preview stays white, like the printed document.
- Performance: The internal service uses at most 512 MB of memory, adjustable with the `ASSOCIAGO_BACKEND_HEAP` environment variable (for example `768m`).
- Security: The Java runtime bundled in the packages is checked against its published checksums before it is included.

## [0.2.4] - 2026-12-07

- Fixed: With a remote MariaDB database, updating from 0.2.3 stopped at startup. The update now succeeds and follows the same rules as the local database: an assembly or an item that belongs to no association goes to "Complete the data" to be assigned.
- Fixed: With MariaDB, deleting an event with participants, an activity or event linked to a coupon, or a person enrolled in the association failed, while it worked with the local database. Both databases now behave the same.
- Changed: The base membership fee has the same precision as other amounts on MariaDB too.

## [0.2.3] - 2026-12-07

- Fixed: The archive can no longer contain links to data that does not exist. Assemblies, inventory, payment methods, chart of accounts and entries always belong to an existing association; votes, attendance and documents to their assembly; transactions, receipts, reimbursements and loans point only to existing memberships, items, events and activities. Updating loses nothing: a broken link is removed while its previous value is kept, data left without the item it belonged to is set aside in full, and every case appears in "Complete the data".
- Fixed: Membership card numbers are unique within the association: when saving, importing or completing data, a number already in use is refused and the message says who has it. Numbers repeated by earlier versions stay with the first membership; the others go to "Complete the data" for a new number.
- Fixed: Each association's identifier is unique.
- Changed: A membership or person with votes or attendance in assemblies cannot be deleted, because they are part of the minutes: use "End membership" instead.
- Changed: In the inventory form, the person an item is assigned to is chosen from the association's people instead of typed as a number.

## [0.2.2] - 2026-12-07

- Added: Settings › General › "Export database" saves a consistent copy of your data (`.db` for the local database, `.json` for MariaDB) wherever you choose.
- Added: Guided restore from a backup for the local database. AssociaGo checks the file before touching anything (that it is intact, that it is an AssociaGo database, that it does not come from a newer version), shows what it contains and asks for confirmation. It then saves a copy of the current data, replaces the database and restarts. If the restart fails, it puts the previous data back by itself. Every restore is recorded in the audit log.
- Security: Saved passwords, such as the remote database password, are encrypted (AES-256-GCM) with a key kept in the system keychain (macOS Keychain, Windows Credential Manager, libsecret or KWallet) or, where none is available, in a file only you can read. Existing passwords are encrypted at the first start, without losing any.
- Security: With an association open, the record of a person from another association cannot be read, edited or deleted; people without a membership stay visible so they can be enrolled.
- Removed: The Snap package. Linux packages are AppImage, `.deb` and `.rpm`.

## [0.2.1] - 2026-12-07

- Added: Linux `.rpm` package (Fedora, openSUSE and derivatives) alongside AppImage and `.deb`.
- Added: A single registry of people. Someone who is a member of several associations, a volunteer or has a medical certificate has one record. Entering a tax code that is already registered is flagged and reuses the same person.
- Added: Members register, kept as required by law and updated automatically at every admission, change, exit and readmission; it cannot be edited or deleted. Filter by year, export to PDF and CSV.
- Changed: In the member list, "End membership" (resignation, exclusion or death, with date and notes) replaces "Delete". Former members stay in the members register, are hidden from the list and can be readmitted.
- Added: Updating loses no data. People are linked automatically only when they share the same tax code; everything else (members without a membership, possible duplicates, certificates and volunteers to check) goes to the new "Complete the data" page, one case at a time, with the old archive's data alongside. Merging two records is a last resort that needs confirmation and keeps a copy of the removed record.
- Added: Bulk member upload with a spreadsheet template in OpenDocument (`.ods`, offered first) or Excel (`.xlsx`) format, with drop-down lists, instructions and three ready-made examples; export and import in `.ods` and `.xlsx` too.
- Added: Privacy notice reminder. Giving every person in the registry the privacy notice and having it signed is the association's responsibility: the reminder appears the first time you open members and whenever a remote database is saved, with a downloadable `.odt` template to adapt.
- Added: An invitation to support AssociaGo with a PayPal donation appears once a month at the first start after signing in, and after every update. You choose the amount (€5, €10 suggested, €25, €50 or another amount), each choice says what it pays for, and PayPal opens with the amount already set. It closes with "Not now", Esc or the X.
- Added: Before changing the structure of an existing database, AssociaGo saves a copy of it and keeps the last five. If the copy fails, the update does not start.
- Changed: Statistics, assembly quorum, membership card and the PDF member list count the memberships of the open association instead of every person in the archive.
- Changed: Deleting an association now archives it: it disappears from the lists and cannot be opened, but its data is kept. Before, deletion either failed or removed transactions and tax documents with it.
- Fixed: Medical certificates and volunteers are linked to the right person; before, a certificate could fail or attach to someone else, and the volunteer list was empty.
- Fixed: The invitation to support the project did not appear at the first start of 0.2.0; anyone who already started 0.2.0 sees it at the next start.
- Fixed: Fiscal year closing, the annual budget and its comparison with the previous year, year comparisons, the cash book and the budget PDF report count only the open association's transactions; before, they also included those of other associations on the same computer.
- Fixed: Income and expense totals are rounded to the cent; with the local database, amounts with decimals could produce totals like 0.9999999.
- Fixed: The base membership fee is saved as an exact amount.
- Fixed: Adding an instructor to an activity and recording an invoice no longer fail on archives created by older versions; existing invoices, payments and instructors are unchanged.
- Fixed: Deleting the user who opened a cash register no longer fails; registers and their transactions are kept.
- Performance: Reading and saving at the same time no longer block each other or fail with "database locked" on the local database.
- Performance: Lists of transactions, events, members and activities stay fast with a lot of data.
- Security: AssociaGo's internal service answers only the app: at every start it creates a key that the app sends with each request, and anything else is refused. The file that holds the key is readable only by you.
- Security: The app window runs isolated and can perform only the few operations it needs; external links, navigation and new windows all go through a single check.
- Security: When the app works on an association, data of another association cannot be read, edited, deleted or created, for every kind of data that belongs to an association (activities, events, transactions, invoices, cash registers, certificates, communications and more). Lists of events, assemblies, inventory and transactions show only the open association's data.
- Security: The formatted text of communications and certificate templates is cleaned when saved (formatting, lists, tables and links remain) and previews are shown in an isolated frame that runs no scripts.
- Security: Membership data sent to the app no longer includes the association's password or the remote database password.
- Security: The audit log can no longer be edited or deleted, and it outlives the association, whose name it keeps. Deleting a person only removes their name from the entries.
- Security: Components with known vulnerabilities have been updated.
- Removed: Remote synchronization, which was only simulated and whose settings exposed the remote database password.

## [0.2.0] - 2026-10-28

Coupons applied at registration, event check-in, motion voting, per-association notifications, an audit log, localized PDFs with signatures, and an interface fully translated into five languages.

- Added: Coupons applied to activity and event registrations: the code is checked and the discount and amount due are previewed; validity, dates, usage limit, minimum amount and scope are enforced, and the usage counter is updated with the registration. The amount due and the coupon appear in the participant list, and income is calculated on discounted amounts.
- Added: Event check-in with undo, arrival time, search in the list and payment status editable from the row; Registered, Present and attendance rate are consistent.
- Added: Motion voting (in favour, against, abstained) with the result calculated according to the type of vote and a preview; motions and participants can be edited, and the attendance list shows members' names.
- Added: Audit log of operations on members, finances, activities, events, assemblies, inventory, volunteers, coupons, budgets, balance sheets, certificates, communications, profile, signatures and database, in a Settings tab filtered by area, action and dates. No sensitive data is recorded.
- Changed: PDFs (membership card, receipt, annual and comparison reports, member list, event and activity reports, minutes, balance sheet, certificates) are A4 and in the interface language, with the signatures saved in Settings › Signatures; the minutes list attendees and proxies by name, and the votes and result of each motion.
- Changed: The interface, the splash screen and service messages are fully translated into five languages, with dates and numbers in the format of the chosen language.
- Fixed: The notification bell belongs to the association: unread counter, opening the linked item, translated texts. Before, it stayed empty.
- Fixed: The active status of coupons and the status and payment of activity participants are shown correctly.

## [0.1.7] - 2026-10-28

- Added: Remote MariaDB database, configured from Settings with a read and write check, optional verified TLS, and credentials never shown back; changing database requires reopening the app and does not move data automatically.
- Added: Consistent backups for MariaDB (JSON snapshot) and for the local database.
- Added: Member export, CSV and JSON examples generated on the fly, and import with preview that saves everything or nothing, skips duplicates and protects against spreadsheet formulas.
- Added: Attendance register: choose an activity, create, edit and delete sessions, and record each participant's status.
- Added: Interface zoom from 50% to 200% in steps of 25%, remembered in Settings.
- Added: A search box in the top bar, every section reachable from the command palette, a remembered theme choice, and "Support AssociaGo" links in App Info and Settings.
- Changed: The user manual is rewritten in five languages from the app's real behavior: first run, sign-in, password recovery, function search, theme, zoom, member import and export, MariaDB and backups, with the limits of partial features stated.
- Changed: A new institutional look: deep-blue grouped navigation, a palette derived from the logo, and consistent surfaces, tables, controls and charts in light and dark theme; the first-run setup and sign-in follow it, with numbered sections, keyboard-friendly choices and soft animations that respect reduced motion.
- Fixed: Email communications were sent with an empty body: the editor content is now sent as text with paragraphs and line breaks; recipients are the association's members, without duplicates, and the status becomes "Failed" when no message could be sent.
- Fixed: Certificates are issued to the right person: individually from the member list, and in bulk to participants who are members, with the recipient's name in the list.
- Fixed: No PDF report could be generated (annual and comparison reports, receipts, minutes, activity and event reports, member list, membership card, final balance sheet); every document now downloads.
- Fixed: The activity PDF report downloads; "Log out" also turns off "Keep me logged in", which otherwise reopened the session immediately.
- Fixed: Volunteer reimbursements are recorded in the association in use instead of always in the first; the inventory loan date is respected; the volunteer list shows real hours and status; the type of vote is visible in motions.
- Fixed: Statuses, categories and types that showed technical codes (inventory, assemblies, volunteers, balance sheets, budgets, certificates, events, deadlines) are translated into five languages.
- Fixed: Assembly details open again, keeping historical votes and decisions.
- Fixed: Editing a member or an activity updates the existing record instead of creating a duplicate; membership card renewal works.
- Fixed: The member pickers for loans and assembly attendance, the active status of payment methods, volunteer details, shifts, reimbursements and deletion, and the theme preference all work.
- Fixed: The dashboard uses the selected association's memberships, events and transactions, shows real recent activity, links to each section and refreshes after quick actions.
- Fixed: "New member" in the command palette opens the form, and the backup in Settings really saves a backup.
- Fixed: When the connection to the internal service is lost, the app says so and offers to reconnect, without repeating changes automatically.
- Removed: The "Expense analysis" panel, whose download button did nothing.
- Removed: A setup procedure that was never shown and allowed the database configuration to be overwritten without signing in.

## [0.1.6] - 2026-08-30

- Maintenance release.

## [0.1.5] - 2026-08-25

- Fixed: The `.deb` package installs the bundled Java runtime with the correct file permissions.

## [0.1.4] - 2026-08-25

- Fixed: The `.deb` package follows Debian conventions for its metadata, changelog and file permissions.

## [0.1.3] - 2026-08-25

- Added: The `.deb` package includes a changelog, copyright information, an icon and an autostart entry, disabled by default.

## [0.1.2] - 2026-08-01

- Added: Password recovery.
- Changed: Improved startup and mail server checks.
