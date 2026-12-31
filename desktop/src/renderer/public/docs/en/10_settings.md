# 10. Settings and database

**Settings** opens from the sidebar or from the profile menu, top right. The tabs are: **Association Profile**, **Finance**, **General**, **Registry**, **Signatures**, **Database**, **Suite**, **AI assistants**, **Audit log**, **Users** and **My account**. Tabs your role cannot use are not shown (see 10.7).

## 10.1 Association Profile

To change the data press **Edit Profile** and, when you are done, **Save Changes**.
- **Identity**: Association Name, Type, Fiscal Code, VAT Number, Foundation Date.
- **Contacts**: Email, Phone, Address, City, Province, ZIP Code.
- **Organization Chart**: President, Vice President, Secretary, Treasurer. These names end up in official documents: the annual financial statement and certificate signatories.
- **Documents**: Statute Path/Link and Regulation Path/Link.
- **Association Logo**: press **Upload New** and choose a PNG or JPG. 500×500 px is recommended.
- **Configuration**: Membership Number Format (`YYYY` for the year, `####` for the sequential number) and Base Membership Fee.

> The card format and base fee are saved, but the member form does not yet apply them automatically (see chapter 2).

## 10.2 Finance

Here you manage **Payment Methods** with **Add Method**:
- **Method Name**;
- **Type**: Cash, Bank Transfer, Online Payment, Other;
- **Active**, i.e. whether the method is available in transactions;
- **Apply Commission**, with **Fixed Commission (€)** and/or **Percentage Commission (%)**.

Each method can be edited or deleted.

## 10.3 General

- **Language**: Italiano, English, Deutsch, Español, Français, Nederlands, Polski and Português, each written in its own language.
- **Theme**: Light or Dark. The choice takes effect after **Save Preferences**. The sun/moon button in the top bar switches the theme instantly.
- **Interface zoom**: 25%, 50%, 75%, 100%, 125%, 150% or 200%. It applies immediately and is remembered. On very small screens, or with a large zoom, scrollbars appear when the window is not big enough, so nothing is cut off.
- **Density**: *Compact* (the default) shows more rows in tables; *Comfortable* leaves more space between rows. It applies immediately and is remembered.
- **Data Management**: **Backup Now** (see 10.6).
- **App Info**: version, license, disclaimers, **Report Bug** (opens a pre-filled email with the version) and the **Support AssociaGo** box with **Donate to support**.
- The **Support AssociaGo** button (the heart at the bottom of the sidebar) opens the invitation to a voluntary donation at any time, with the suggested amounts; close it with **Esc** to keep working.

## 10.4 Registry, Signatures and Audit log

- **Registry**: the association's Locations, Documents and Deadlines (see chapter 18).
- **Signatures**: the institutional signatures (see chapter 16).
- **Audit log**: the list of data creations, changes and deletions, with filters by area, action and dates (see chapter 18).

## 10.5 Database

AssociaGo can work with two types of database:

| | **Local SQLite** (default) | **Remote MariaDB** |
|---|---|---|
| Where the data is | In a file on the computer | On a MariaDB server run by your organization |
| Typical use | A single workstation | Several workstations on the same data |
| Configuration | None | Host, port, database, user, password |

The box at the top shows the database in use: **Active: local SQLite** or **Active: MariaDB**.

### Connecting a MariaDB database
1. Ask your administrator for an **empty, dedicated database** and a user with read, write and table creation permissions.
2. Make a backup (see 10.6).
3. Turn on **Use Remote Database** and fill in **Host**, **Port** (usually 3306), **Database Name**, **Username** and **Password**.
4. If the server requires it, turn on **Use SSL Connection**. AssociaGo verifies the server certificate.
5. Press **Test connection**. AssociaGo opens the connection and tries to write and read back a temporary value. If it succeeds, "Connection verified: read and write succeeded." appears.
6. Press **Save Database Settings**. Saving repeats the test: if the credentials are wrong, the configuration is not saved.
7. **Close and reopen AssociaGo.** The new connection only activates when you reopen it.

The first time it opens on an empty database, AssociaGo creates the tables and shows the first-launch form (chapter 1) so you can create the association on the server.

### Things to know
- **Data is not transferred.** Local SQLite and MariaDB remain two separate stores. To move members from one to the other, use CSV/JSON export and import (chapter 2).
- To go back to SQLite, turn off **Use Remote Database**, save and reopen the app. The local data is still there.
- The database password is never shown again. If you leave the field empty and do not change host, user and database, the saved one remains valid.
- Connection errors do not show internal addresses or credentials.

## 10.6 Backup

**Backup Now** (Settings › General) saves a copy of the database in the `backups` folder of AssociaGo's data (`~/.associago/backups` by default). When it finishes, the file path is shown.

- **SQLite**: a consistent copy of the database (`.db`), created even while the app is in use.
- **MariaDB**: a JSON snapshot (`.json`) of all tables.

The backup only includes the database: logos and external files are not included.


### Automatic backup

In **Settings › General**, below **Backup Now**, the **Automatic backup** box copies the database on its own:
- **Frequency**: **Every day**, **Every week** or **Off**;
- **Copies to keep**: from 1 to 60; beyond this number the oldest automatic copies are deleted.

Press **Save**. Below appear the date of the last copy, the date of the next one and how many copies are kept. Automatic copies are stored in `backups` with names starting `associago_auto_…`; manual backups and those made before an upgrade are never deleted.

The first copy comes about ten minutes after start-up, then at the chosen frequency, while the app is open. With a local database the automatic backup runs every day, keeping 7 copies, until you change it; with a MariaDB server it is off, because backups are the server's job. If a copy fails a warning appears: check the free space and the permissions of the data folder.

### Remote copy

Also in **Settings › General**, the **Remote copy** panel sends a copy of backups and exported documents off the computer. Under **Where to copy** choose:
- **WebDAV server (Nextcloud, ownCloud, NAS, pCloud, Koofr…)**: your own server or a service that speaks WebDAV. Pick yours under **Service** and complete the **WebDAV address**, then **User name** and **App password** (preferably a password created for the app in the server settings). The address must start with `https://`; `http://` is allowed only on this computer or the local network. If the server uses a self-made certificate, **Test connection** shows its fingerprint: compare it with the one on the server and tick **I trust this certificate**.
- **Cloud synced folder (Google Drive, OneDrive, Dropbox, iCloud Drive…)**: choose the folder your cloud app keeps in sync, among those found on the computer or with **Browse…**. AssociaGo only writes files to the disk: the cloud app uploads them, with no password or access to give AssociaGo.

In **Destination folder** (usually `Suite`) AssociaGo uses only `Suite/AssociaGo`: backups go to `backups`, documents to one folder per association and year. Choose **Copy backups** and **Copy exported documents**, press **Test connection** and then **Save and turn on**.

The copy starts after the backup or export and never slows it down. Next to each file there is a `.sha256` file with its fingerprint; a file with the same name is never overwritten. The server keeps as many automatic copies as the computer does; nothing else is deleted. If a copy fails, the panel says so and the backup is tried again at the next check. **Pause copies** stops them; **Forget the server** deletes the settings and the password without touching the files already copied. The password is stored encrypted and never shown.

### Exporting the database

**Export database** (same tab) downloads a consistent copy of the database wherever you choose: a `.db` file for SQLite, a `.json` snapshot for MariaDB. It is the safe way to move your data to another computer: do not copy the file in use by hand.

### Restoring from a backup

**Restore from a backup…** (local SQLite database only) replaces the current data with those of an AssociaGo `.db` file, step by step:

1. Choose the file. AssociaGo checks it before touching anything: it must be an intact AssociaGo database, not newer than the installed version. A damaged, foreign or newer file is refused with the reason.
2. A window shows what the file contains (associations, people, data version). Cancel, or confirm.
3. On confirmation AssociaGo saves a copy of the current data in `backups` (`pre-restore_…` file), stops the internal service, replaces the database and starts it again. The restore is recorded in the activity log.
4. If the service does not start with the restored data, AssociaGo puts the previous data back on its own and tells you.

When it finishes press **Reload AssociaGo** and sign in again. The MariaDB JSON snapshot serves as an archive and cannot be restored from the interface.

### Updates and the automatic copy

When a new version of AssociaGo needs to upgrade the database, it first saves a copy of your data in `backups` on its own (`pre-migration_…` files; the last five are kept). If the copy fails, the upgrade does not start and your data stay as they were.

If the upgrade fails, the change is undone and your data do not change. AssociaGo opens a window with four choices:

- **Restore the copy from before the upgrade**: puts your data back as they were before the upgrade, to go back to the previous version of AssociaGo. The current database stays in `backups` (`failed-upgrade_…` file).
- **Open the logs folder**: shows the log files.
- **Export diagnostics**: saves a text file to send to support, with versions, the error and the warning lines of the log; e-mail addresses, tax codes, IBANs, numbers and quoted values are removed.
- **Quit**.

## 10.7 Users and roles

Everyone who works for the association has their own account: they sign in with username and password, and the **Audit log** shows who made each change (column **Who**), including sign-ins, sign-outs and failed attempts.

### My account
**My account** (in the profile menu, or among the tabs of **Settings**) shows your name, username and role. To change your password, enter the current one and the new one twice, at least 10 characters. Sign-ins remembered with *Keep me logged in* will have to be repeated.

### Managing users
The **Users** tab is for administrators only.
- **New user**: full name, username, role and a provisional password of at least 10 characters. Give it to the person: at the first sign-in they choose their own.
- The pencil button changes name and role; the username stays the same. The new role applies at once, even to someone already working.
- The key button sets a new provisional password and closes the person's open sessions.
- **Deactivate** closes the person's sessions at once and stops them signing in; **Reactivate** gives the access back. Accounts are never deleted, so the log keeps the names.
- You cannot change your own role or deactivate your own account: another administrator must do it. At least one active administrator always remains.

### Roles
| Role | What it can do |
|---|---|
| Administrator | Everything, including users, backups and the database. |
| President | All the association's data and settings, and the change log; not users or the database. |
| Secretary | Members, medical certificates, privacy, activities, events, assemblies and communications. |
| Treasurer | Income and expenses, budgets, annual accounts, payment methods and volunteer expenses. |
| Operator | Activities, events, attendance, inventory and volunteers; reads the rest. |
| Auditor | Reads everything, including privacy and the change log; changes nothing. |
| Read only | Reads the association's data; changes nothing. |

Every role reads the association's data, with some exceptions: medical certificates are seen only by administrator, president and secretary; privacy requests and data retention also by the auditor; the audit log by administrator, president and auditor. Users and database stay with administrators. With the auditor and read-only roles, a band at the top reminds you that data can be read but not changed. AssociaGo checks the role at every operation, so an action the role does not allow is refused even when started another way.

## 10.8 Suite: connection with LibrePM

The **Suite** tab (administrators only) connects the association to LibrePM, open on the same computer or, with the local network turned on, on another computer of the same network. The two apps exchange only references (code, name and state of projects, events, activities); tax codes, contact details and health data never leave AssociaGo. Each one keeps working on its own.

Press **Pair and import** and follow the steps:
1. **Pair the two apps**: show a code to type in LibrePM, or type here the code LibrePM shows. The code works once, for five minutes; after five wrong codes you have to wait five minutes.
2. **Bring in LibrePM data**: AssociaGo reads what LibrePM already holds and asks which kinds to review.
3. Each chosen record becomes a step in **Complete the data**: **Link** it to a person of the registry (the one with the same name is suggested) or **Keep as reference**. Nothing is merged on its own.

The panel shows whom the association is paired with, the last contact and the notices waiting. If LibrePM stays closed for a long time, an undelivered notice appears in **Complete the data** with **Try again**. **Unpair** ends the connection: each app keeps its own data. Pairings and unpairings appear in the **Audit log**, area **Suite**.

### On the local network

If LibrePM runs on another computer of the same network, an administrator turns on **Local network** at the bottom of the **Suite** tab: choose this computer's address, keep the suggested port (47811) or choose another, read the warning and press **Turn on the local network**. The switch applies to the whole installation and stays off until someone turns it on. AssociaGo then answers the other computers only for the suite, over an encrypted connection, and only to an app paired with a code.

To pair, show the code as usual: the box also shows the address and the **fingerprint** of this computer's certificate, to type and compare in LibrePM. To type LibrePM's code here instead, write the https address LibrePM shows, press **Read the fingerprint** and compare it group by group with the one LibrePM shows: if even one character differs, do not pair. From then on each app trusts only the certificate it compared. If the other app's certificate changes, the panel says so and nothing is exchanged until you unpair and pair again.

The certificate lasts five years, and a month before it expires the panel warns you. **New certificate** replaces it and ends the pairings made on the local network with the old one, which you then make again. Turning the switch on or off and every new certificate appear in the **Audit log**.

## 10.9 AI assistants

An AI assistant installed on this computer (Claude Code, Claude Desktop, Codex, Gemini CLI or another one that uses MCP) can read the association's data and prepare drafts. The feature is **off** until an administrator turns it on, and AssociaGo never starts an assistant by itself.

> What an assistant reads is sent to the company that runs it. Before you turn the feature on, check that the association agrees.

### Turning the feature on
An administrator opens **Settings › AI assistants** and turns on **Allow AI assistants in this association**. The switch **Also allow names, contacts and free texts** is separate: without it an assistant sees dates, places, states, totals and the number of members, but not the people. Turning the feature off takes effect at once for everyone and also withdraws the consent on data about people.

Tax codes, medical certificates, personal data requests, single transactions, votes and attendance never leave AssociaGo, whatever you choose.

### Connecting an assistant
Each user creates their own connections:
1. Press **New connection** and choose the assistant.
2. Choose what it **Can read** and what it **Can create**. Only the items your role allows are shown.
3. Choose the **Duration** (7, 30, 90 or 365 days) and press **Create connection**.
4. Press **Copy** and paste the text where indicated. It contains the key, which cannot be shown again: if you lose it, revoke the connection and create another one.

The assistant works while AssociaGo is open. The events and messages it creates are always **drafts**: check them yourself, then confirm or send them. A deadline created by an assistant is an ordinary open deadline.

**Revoke** closes a connection at once. A password change closes all of them too; if your role changes, the permissions you no longer have stop working. Every reading, creation or refused request appears in the **Audit log**, area **AI assistants**, with the name of the connection.
