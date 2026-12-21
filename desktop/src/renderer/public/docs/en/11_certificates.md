# 11. Certificates and Attestations

The **Certificates** page has two tabs: **Templates** and **Issued**. At the top you find the **New Template** and **Issue Certificate** buttons.

## 11.1 Templates

For each template the table shows name, type, layout (orientation / size) and status **Active** or **Inactive**. The actions are the **pencil** icon (edit) and the **trash** icon (delete, after confirming with **Delete template**).

> If the template has already been used to issue certificates, deletion fails and a database error message appears. There is no dedicated warning.

## 11.2 Creating a template

Press **New Template**. On the left there are four tabs, on the right the **Preview**.

### General
- **Name** (required: without a name **Create** stays disabled). It also becomes the certificate title.
- **Type**: Participation, Attendance, Training, Membership or Custom.
- **Active**: toggle.
- **Minimum attendance (%)**: optional. For certificates issued for an activity, only participants who attended at least this share of the sessions recorded in **Attendance** (chapter 14) receive one; people marked present or late count. Empty means no minimum.

> The **Active** status is informational only: inactive templates also appear when issuing and can be used.

### Body
Write the text in **Body Template**, with the same formatting buttons as messages. **Insert field** adds a dynamic field at the cursor position:

| Field | Replaced with |
|-------|----------------------|
| `{{firstName}}`, `{{lastName}}` | recipient's first and last name |
| `{{fiscalCode}}` | recipient's fiscal code |
| `{{associationName}}` | association name |
| `{{date}}` | issue date |
| `{{activityName}}`, `{{activityCategory}}` | activity name and category (activity issuing only) |
| `{{eventName}}`, `{{eventType}}` | event name and type, as an internal code (event issuing only) |

Activity and event fields stay as literal text if the certificate is not issued from an activity or an event. In the PDF the body becomes plain text: headings, bold and lists are not kept.

### Layout
- **Orientation**: **Landscape** or **Portrait**.
- **Paper Size**: A4, A3 or Letter.

> The paper size is saved but not used: the PDF is always A4, in the chosen orientation.

### Signatories
Tick the **Signatory Roles**: President (preselected), Secretary, Treasurer. In the PDF each role has a signature block with the image, name and office taken from **Settings › Signatures** (chapter 16); if there is no saved signature for a role, the name from the **Organization Chart** (**Settings › Association Profile**) appears above a blank line.

### Preview
Shows the title, the body with sample data (e.g. "Mario Rossi") and a signature line for each ticked role. It follows the chosen orientation.

Press **Create** (or **Save** when editing).

## 11.3 Issuing certificates

Press **Issue Certificate** and choose the **Template**.

### To a member
1. In **Member** choose a name from the association's member list.
2. Press **Issue**.

### To all participants
Under **Or issue in batch for all participants:**
- choose an **Activity** and press **Batch Issue for Activity**: active participants enrolled as members receive the certificate;
- or choose an **Event** and press **Batch Issue for Event**: participants registered as members receive the certificate; guests are skipped.

The buttons only appear after you choose a template and an activity or event. You can also batch-issue from the **Certificates** tab of an activity (chapter 3).

If the template has a minimum attendance, a summary appears once you choose the activity: how many participants reach it and who would be left without a certificate, with their percentage. Batch issue skips anyone below the minimum.

> There is no duplicate check: if you repeat the issue, each recipient receives a new certificate.

Each certificate gets a sequential number in the format **CERT-YEAR-NNNN**. The text and title are frozen at the time of issue: changing the template afterwards does not change certificates already issued. Signatures, instead, are read on every download, according to the template's roles.

## 11.4 Issued certificates and PDF

The **Issued** tab (with the counter) lists **Certificate** (number), **Recipient** (member name) and **Issued At**. The **download** icon downloads the PDF (A4, with number and date in the interface language), which contains:
- title (template name), number and issue date;
- body with the data filled in;
- a signature block for each signatory role (image, name and office);
- a QR code in the bottom right with number, association, date and verification code;
- the **Verification code** in the bottom left; if the certificate has been withdrawn or replaced, a red notice under the number gives the date and the reason, or the number of the new certificate.

> On each download a SHA-256 checksum of the PDF is calculated and saved, but it is not printed on the document or shown in the interface.

The **Status** column says whether the certificate is **Valid**, **Withdrawn** or **Replaced**. The certificate number is a link: it opens its details with title, recipient, date, status and **Verification code**.

## 11.5 Withdrawing or replacing a certificate

A certificate issued by mistake is not deleted: it is withdrawn or replaced, and stays in the register with the reason.

1. In the **Issued** tab, open the certificate from its number.
2. Write the **Reason for withdrawal or replacement** (required: without a reason the buttons stay disabled).
3. Press **Withdraw** to withdraw it, or **Replace** to withdraw it and issue a new one straight away, with a new number, from the same template for the same person. Confirm.

The new certificate uses the template's current text: correct the template first if the mistake was there. A withdrawn or replaced certificate cannot be withdrawn or replaced again.

## 11.6 Checking a certificate

In the **Issued** tab, the **Check a certificate** panel checks a certificate someone shows you. Enter the **Number** and the **Verification code** printed on the document (both are also in the QR code) and press **Check**. The answer says whether the certificate is valid, whom it is made out to and which association issued it, or whether it was withdrawn (with date and reason) or replaced (with the new number).

> The answer shows the data the association recorded: compare it with the document. If they differ, the document has been altered. Certificates issued with earlier versions of the app get their code the first time their PDF is downloaded.
