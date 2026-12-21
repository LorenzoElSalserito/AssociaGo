# 15. Communications

The **Communications** page (sidebar, **Governance** group) is used to prepare and send emails to members. It has two tabs: **Messages** and **Templates**; next to each one a counter shows how many items it contains.

## 15.1 Templates

In the **Templates** tab press **New Template** and fill in:
- **Name** (required; without it the **Create** button stays disabled);
- **Subject**;
- **Message text**: the message, written with the formatting buttons above it: heading, bold, italic, bulleted and numbered list, link (web or e-mail addresses only) and clear formatting. **Insert field** adds `{{name}}` (recipient's first and last name) or `{{associationName}}` (association name) at the cursor; they are filled in when the message is sent. Pasted text arrives without formatting, and from the text Alt+F10 moves to the buttons.

The table shows **Template Name** and **Subject**. The actions on each row are edit (pencil, then **Save**) and delete (trash, with confirmation).

## 15.2 Creating a message

In the **Messages** tab press **New Message**.
- **Apply Template**: appears only if at least one template exists and only for new messages. It copies the template's subject and body into the message.
- **Subject** (required).
- **Sender Name** and **Sender Email**. The email becomes the message sender; if you leave it empty, `noreply@associago.local` is used. The sender name is saved but does not appear in the email.
- **Segment Filter**: free text field. If it contains the word `active` the message goes only to members with an active membership; any other text, or an empty field, means all members of the association with an email address.
- **Purpose of the message**: **Institutional** (convocations, dues, deadlines and the life of the association) is sent to every member; **Informational or promotional** (newsletters and promotions) is sent only to people with a valid consent to informational emails (chapter 2, Consents). A new message starts as Institutional. If you change the purpose or the filter of a draft, its recipients are resolved again.
- **Message text**, with the same editor and fields as templates.

Press **Create**. The message starts in **Draft** status.

The messages table shows **Subject**, **Status**, number of **Recipients** and creation **Date**. Only drafts can be edited (pencil); the trash deletes the message after a confirmation.

## 15.3 Recipients and sending

Click a message to open its detail. For a draft:
1. press **Resolve Recipients**: the app builds the list from the association's members, based on the Segment Filter, and shows how many recipients it found. Each email address appears only once; if you press it again, the list is rebuilt from scratch. For an informational message, people without a valid consent stay in the list with the state **Left out: no consent** and receive nothing; consent is checked again when the message is sent. At the end of an informational email the app adds a line that says why the person receives it and how to stop receiving it;
2. press **Send** (active only after resolving recipients) and confirm.

The email is sent as plain text: the content written in the editor is converted keeping paragraphs and line breaks, without formatting. Before an important communication, try sending one to your own address.

## 15.4 Detail and statistics

At the top, four boxes: **Total Recipients**, **Delivered**, **Failed** and **Sent At**. Below you find the **Message Content** and the **Recipients** table with name, email, status (Pending, Sent, Failed or Left out: no consent) and send time.

"Delivered" means the mail server accepted the email, not that it reached the member's inbox.

When sending finishes, the message moves to **Sent**; if no email was accepted by the server, it moves to **Failed**. For partial sends, check the **Failed** box and the recipients' status column.

## 15.5 Configuring the mail server

There is no screen in the app for the email server: your administrator configures it by setting these environment variables before starting AssociaGo.

| Variable | What it is for | Value if missing |
|---|---|---|
| `SMTP_HOST` | address of the outgoing mail server | `localhost` |
| `SMTP_PORT` | server port (usually 587 or 25) | `25` |
| `SMTP_USER` | mailbox username | empty |
| `SMTP_PASSWORD` | mailbox password | empty |
| `SMTP_AUTH` | `true` if the server requires username and password | `false` |
| `SMTP_TLS` | `true` to use the encrypted STARTTLS connection | `false` |

Without these settings the app looks for a mail server on the computer itself: there almost never is one, so all emails end up as **Failed**.
