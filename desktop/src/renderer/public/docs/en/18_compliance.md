# 18. Compliance and Audit

The compliance tools available today are in the **Settings › Registry** tab: the association's locations, institutional documents and deadlines, and the register of requests about personal data.

**Audit log.** AssociaGo automatically records every **creation**, **change** and **deletion** of the main data: members and memberships, transactions and invoices, activities, events and participants, assemblies and motions, inventory and loans, volunteers, shifts and reimbursements, coupons, budgets, financial statements, certificates, communications, association profile, signatures and database settings.

To consult it open **Settings › Audit log**. The table, starting from the most recent entry, shows:
- **Date and time** of the operation;
- **Area** (for example Members, Finance, Events);
- **Action**: Created, Updated or Deleted;
- **Record**: the data type and its identification number;
- **Details**: for changes, the names of the changed fields.

You can filter by **Area**, **Action** and date range (**From**, **To**); **Clear filters** goes back to the full list. Entries are split into pages of 25.

What is **not** recorded:
- field values, neither before nor after the change: only their names;
- passwords, access codes, database credentials, logo and signature images;
- who performed the operation: access is per association, not per individual user.

> Each association sees only its own log. The log cannot be edited from the app and is deleted together with the association.

**Exported documents.** Every PDF and Excel file the app produces (membership cards, receipts, financial reports, lists, reports, minutes, certificates, annual accounts, members register) gets a number in the form **YEAR-NNNNNN**. The footer of every PDF shows the association's details, the page number, the warning to check the document and, on the right, its number and the date and time it was generated; in Excel files the same details are on the **Notice** sheet. The file name gives the type, the detail, the date and the time, for example *receipt_42_20261212_213005.pdf*.

Below the audit log, **Exported documents** lists the documents, newest first, with **Number**, **Type**, **File name** and **Generated on**. In **Check a file**, choose a PDF, Excel or CSV file: the app computes its fingerprint (SHA-256) and compares it with the recorded ones. If the file is identical to a document the association exported, you see its number, type and date; if it has been changed even slightly, it is not recognised. The file stays on the computer and is not sent to anyone.

## 18.1 Locations

Fill in the row at the top and press **Add**:
- type: **Registered office**, **Operational site** or **Project site**;
- **Name**, **Address**, **City** and province (**Prov.**).

The table shows **Type**, **Name**, **Address** and **Contacts**. The trash deletes the location.

> The **Contacts** column stays empty: the form has no fields for the location's phone and email.

## 18.2 Documents

To archive the statute, regulations and other deeds:
1. choose the type: **Statute**, **Regulations** or **Attachment**;
2. enter a **Title**;
3. select the file and press **Upload**.

The file is copied into AssociaGo's data folder. The table shows **Type**, **Title** and, in the **File** column, the path where it is stored. The trash deletes both the row and the copied file.

> You cannot open or download the document from the app: to consult it, open the file from the path shown.

## 18.3 Deadlines

To track obligations such as insurance renewals, tax returns or mandatory assemblies:
- **Title** and due date;
- category: **Tax**, **Legal**, **Governance**, **Insurance** or **Other**;
- a numeric field, preset to 30: the days of advance notice.

Press **Add**. The table shows **Title**, **Due date**, **Category** and **Status**. When the obligation is fulfilled press **Mark completed**: the deadline becomes completed and the button disappears. The trash deletes it.

> Deadlines are a reminder to check by hand. The advance notice days are saved, but the app sends no alerts or notifications, does not flag overdue deadlines and does not recreate recurring ones.

> Deletions in this tab (locations, documents, deadlines) always ask for confirmation, naming the row you are deleting, and cannot be undone.

## 18.4 Requests about personal data

When a person asks to see, correct, erase, restrict or receive their data, or objects to its use, record the request at the bottom of the **Settings › Registry** tab, in the **Requests about personal data** box:
- **Person**: who made the request;
- **Type**: **Access**, **Rectification**, **Erasure**, **Restriction**, **Portability** or **Objection**;
- **Received on**: the date it arrived (not in the future);
- **Details**: what is asked, optional.

Press **Add**. The deadline is one month after receipt. The table shows **Received on**, **Person**, **Type**, **Due** (or the closing date) and **Status**: **Open**, **Extended**, **Overdue** once the deadline has passed, **Answered** or **Refused**. The number next to the title counts the requests still open.

- **Extend** (once only): give the reason; the deadline moves to three months from receipt. The person must be told the reason within the first month.
- **Close**: choose **Answered** or **Refused** and write what was done; for a refused request, the reason and the rule that justifies it (for example data the law requires to be kept, such as the members register).
- **Anonymize now** (administrator and president only, erasure requests only): if the person no longer has active memberships in any association, their data is anonymized at once, without waiting for the 15 years (see 18.5). Choose the person, if the request is not already tied to a record, check the proposed outcome and press **Anonymize and close the request**: the request becomes **Answered** and the members register keeps the name, as the law requires.

> Requests cannot be deleted: the register shows how and when the association replied. Every creation and change appears in the audit log, area **Privacy**. The app keeps the register; the reply itself (a copy of the data, corrections, erasures) is prepared separately.

## 18.5 Retention of personal data

People who no longer have any relationship with an association stay on file for **15 years** after their last relationship ended; after that their data must be anonymized. The end of the relationship is the latest of: leaving, expiry or last renewal of the membership, and last registration for an activity or event, in any association the app manages. Someone with a membership that is still active or suspended is never listed.

The **Retention of personal data** panel, at the bottom of **Settings › Registry**, lists the people who have reached that point with the **End of last relationship** date, and counts the guests of events that ended by the same date. Nothing happens on its own:
1. keep the people to anonymize selected (untick anyone who must be kept longer);
2. press **Anonymize** and, to confirm, type the number shown.

What happens:
- first and last name become a code such as *ANON-000042*; tax code, contact details, address, date and place of birth are deleted;
- medical certificates and their files are deleted; notes on volunteering, memberships and registrations are emptied;
- event guests keep only a code and their registration, without name or email;
- the person's record can no longer be edited.

What stays: the **members register**, which the law requires, with the names; accounting entries and receipts; the audit log, where the operation appears as **Anonymization**.

> Anonymization cannot be undone. Backups already made still hold the old data until rotation replaces them.
