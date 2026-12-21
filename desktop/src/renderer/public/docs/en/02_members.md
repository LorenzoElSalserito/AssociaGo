# 2. Member Management

The **Members** section holds the personal records of the people enrolled in the association and their memberships.

## 2.1 Member list

The table shows each member's name, email, role, expiry and status.
- **Search members...** filters by first name, last name or email.
- The actions on each row are **Edit**, **Renew Membership** and **End membership**; for former members **Reinstate**. Former members are hidden: the **Show … former members** switch brings them back.
- At the top you find **Members register**, **Privacy notice** and, if the update left data to sort out, a notice with a **Start** button (see 2.6).
- In **ASD** associations the status of the sports medical certificate is also shown. At the top of the list a warning flags expired certificates and those expiring within 30 days.

## 2.2 New member and editing

Press **Add Member**, or use *Register New Member* from the Dashboard or "New Member" from the function search (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Personal details
- **First Name**, **Last Name**, **Date of birth** and **Sex** are required.
- **Cadastral code (e.g. H501)** is the code of the municipality of birth (e.g. H501 for Rome).
- **Fiscal Code** is required. The **Calculate** button derives it from first name, last name, date of birth, sex and cadastral code.
- Contacts: **Email**, **Phone**, **Address**, **City**, **ZIP Code**.

> **One registry.** Each person appears once, even if they are a member of several associations or a volunteer. If the tax code you enter is already registered, AssociaGo says so and reuses the same person instead of creating a duplicate; if they are already a member of this association, saving is refused.

### Membership
- **Card number**: free field, but unique within the association: if another member already has the number, the app says so and does not save. Left empty, the member has no card.
- **Registration date (payment received)**: required, it cannot be in the future. It also serves as the payment date.
- **Type / Offices**: you can tick more than one (Ordinary member, Founding member, Honorary member, President, Vice president, Secretary, Treasurer, Board member).

### Membership fee
For a new member only, **Record membership fee payment** also creates the income entry in Finance:
- suggested amount €20.00, editable;
- method chosen from Cash, Bank Transfer, POS / Card and PayPal.

When editing, the checkbox is not available: later payments are recorded in Finance. The card format and base fee from Settings are not yet applied automatically in this form.

### Sports medical certificate (ASD only)
The **Sports Medical Certificate** section collects:
- type (Agonistic or Non-Agonistic);
- issue date and expiry date;
- certifying doctor, facility and notes.

### Consents

When you edit a person already on file, the **Consents** box shows what they agreed to: the consent, the **Lawful basis**, the day it was given, **Valid until** and the state (**Valid**, **Expired** or **Withdrawn**). To add one, choose the **Consent** (Informational emails, Processing of data for membership, Photos and videos, Sharing data with third parties), the lawful basis and, if needed, the last day it is valid, then press **Record consent**. **Withdraw**, after a confirmation, ends the consent from that moment: it stays in the history with the date it was withdrawn. For a new person the box appears after the first save. Informational messages (chapter 15) reach only people with a valid consent to informational emails.

## 2.3 Renewal and end of membership

- **Renew Membership** asks for confirmation and moves the expiry to **one year from today**. Renewal records no payment: record the fee in Finance.
- **End membership** opens a form with the reason (**Resignation**, **Exclusion**, **Death**), the **exit date** (not before admission) and notes for the register. The member is not deleted: they stay in the registry and in the members register with the exit date.
- **Reinstate** reopens the membership of a former member; the register records the reinstatement.

## 2.4 Import and export (ODS, Excel, CSV, JSON)

Press **Import or export members** to open the panel.

### Bulk upload with a spreadsheet
1. Press **Download the template (.ods)**: it is in OpenDocument format, open and free, and opens in LibreOffice and any spreadsheet. If you use Excel, press **Excel template (.xlsx)**: the content is the same. The file has three sheets:
   - **members**: the sheet to fill in, one row per member. The first row holds the column names (do not change it), the second readable labels. Status and gender have a drop-down list.
   - **examples**: three ready examples to copy, **never imported**:
     - *Mario Rossi*, complete member with tax code, active;
     - *Giulia Bianchi*, no tax code and two offices (`MEMBER,SECRETARY`, comma-separated);
     - *Luca Verdi*, **resigned** member: status `RESIGNED`, with exit date and reason.
   - **instructions**: what to write in each column.
2. Fill in the **members** sheet, save and choose the file with **ODS, Excel, CSV or JSON file**.
3. Press **Generate Preview**, check the summary, then **Confirm Import**.

Rules:
- first name, last name and admission date are required; for exit statuses (`RESIGNED`, `EXCLUDED`, `DECEASED`) the **exit date** too;
- dates as `YYYY-MM-DD` or `DD/MM/YYYY`, or as spreadsheet dates;
- a person is recognised **only by tax code**. If a row has the same email as a registered person but no tax code in common, it is imported as a new person and goes to **Complete the data** as a possible duplicate for you to check;
- if a row is invalid, the import is blocked and no data is written;
- members already enrolled are skipped, without overwriting data;
- limit of 5000 rows and 5 MB per file.

### CSV and JSON
**CSV example** / **JSON example** download the same examples in those formats; **Export** downloads all current members as ODS, Excel, CSV or JSON. In the CSV export, cells that start with `=`, `+`, `-` or `@` are protected, so spreadsheets do not run them as formulas.

## 2.5 Members register

The **Members register** (People menu, or button on the Members page) is the legally required record of admissions and exits. AssociaGo writes it on every admission, data change, exit and reinstatement, and never lets its lines be deleted.
- Each membership has a **progressive number**, the person's data, the card, the admission date and the exit date with its reason.
- **Year** shows who was a member in that year (admitted by the end of the year and not gone before it).
- **Export PDF** produces the printable register, **Export CSV** the spreadsheet file.
- **Export Excel** produces an .xlsx file with dates and numbers ready to sort and filter; the last sheet, **Notice**, shows the association, when the file was made and the reminder to check the document.
- Lines *carried over from the previous archive* come from the AssociaGo version you used before the update.

## 2.6 Complete the data after the update

Earlier versions kept members, volunteers and users in separate archives. The update brings them into one registry **without losing anything**: it links people on its own only when the tax code matches. What it cannot place with certainty goes to **Complete the data** (People menu), one case at a time, with what the old archive held on the left and the form already filled in on the right.

Examples:
- **Member to complete**: *Anna Neri* was in the old members list without a valid membership. Check the data, choose status and admission date and press **Record the membership**; if she was not a member, **Keep in the registry only**.
- **Possible duplicate**: *Marco Gialli* appears twice with the same email and no tax code. If they are different people press **They are different people**.
- **Medical certificate to check**: the certificate may be on the wrong person. Confirm or press **Link to …**.
- **Volunteer without association** and **Assembly participant**: confirm or correct the link.

From version 0.2.3 the update also checks the links between data and the card numbers:
- **Repeated card**: two memberships had the same number. The number stays with the first; give the other a new one or leave it without a number for now.
- **Link removed**: a record pointed to something that no longer exists (for example a transaction linked to a deleted membership). The link was removed and the previous value is shown; press **I have checked**.
- **Record set aside**: a record was left without the item it belonged to (for example a vote on a deleted motion). It was not deleted: you find it in full under **Kept data**.
- **No association**: an assembly or an inventory item saved without an association. Assign it to the open one.

**Later** postpones a case. Resolved cases stay listed at the bottom with their outcome.

**Merging two records is the last resort.** It sits under **Other options**: use it only if two records really are the same person and you cannot fix the data another way. Choose the record to keep and confirm; the other one's links move to the kept record and a copy of the removed record stays in the history. Merging is refused if the two records have different tax codes or are both members of the same association.

## 2.7 Privacy notice

Every person in the registry must receive the privacy notice (GDPR arts. 13-14) and sign it for the consents. **AssociaGo does not do it for you: it is your and your organisation's responsibility.**
- The first time you open the Members page of each association a notice appears: tick the acknowledgement to go on.
- Each time you save a **remote database** in Settings the notice appears again, because the data will sit on a third party's server: state it in the notice and appoint the provider as data processor (GDPR art. 28).
- **Download the template (.odt)** gives you a notice to adapt (opens in LibreOffice or Word): replace the text in [square brackets] and have it checked by whoever handles privacy. The **Privacy notice** button on the Members page reopens it at any time. The template is in Italian.

> The printable membership card is not yet available from the interface.
