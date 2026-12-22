# 1. AssociaGo: introduction, access and interface

**AssociaGo** is the desktop management app for associations (APS, ASD, ODV, ETS). Your data stays in a local SQLite database, or in a MariaDB database run by your organization (see chapter 10).

This manual describes the features as they exist in the application. When a feature is only partial, it says so.

## 1.1 First launch and login

### First launch: setting up the association
If there is no association on the computer yet, AssociaGo opens the **Setup New Association** form, split into two sections:

1. **Association details**: *Association Name*, *Type* (APS, ASD, ODV, ETS, Other) and *Fiscal Code (C.F.)*. Below the field you see the expected format for the chosen language: for Italian it is 11 digits.
2. **Administrator access**: your *Full name*, the *Username* you will sign in with (3 to 64 characters: lowercase letters, numbers, dot, hyphen or underscore), the *Admin Email* and the *Administrator password*, at least 10 characters. The eye icon shows or hides the password.

Select **Keep me logged in** if you want to sign in automatically next time, then press **Initialize Database**. If a field is missing or not valid, a summary of the errors appears and nothing is created. When it is done you enter the application as administrator.

### Login
On later launches you see **Select Association** with the associations already used on this computer. You can select them with the mouse or the keyboard (Tab, then Enter).

- Choose the association, enter your **Username** and password and press **Login**. The username of the last sign-in on this computer is already filled in.
- Everyone has their own account, with a role that decides what they can change (see 10.7).
- If an administrator gave you a provisional password, at the first sign-in you choose your own (**Choose your password**) before entering.
- **Keep me logged in** remembers the sign-in on this computer for 30 days: next time you enter without the password. **Logout** or a password change cancels it.
- After 30 minutes without activity the session expires and you return to the sign-in screen.
- After five wrong attempts in a row, the next attempt has to wait 30 seconds; the wait doubles with each further error, up to 15 minutes.
- **Add another association** opens the setup form again.
- The trash icon removes the association from this computer's list, after a confirmation. The data in the database is not deleted.
- In the top right corner is the language button, with a globe and the code of the language in use (for example EN). It opens a menu of the eight languages, each written in its own language: Italiano, English, Deutsch, Español, Français, Nederlands, Polski, Português. The language in use has a check mark. You can also use it from the keyboard: the arrow keys move through the list, Enter chooses, Esc closes the menu, and typing a letter jumps to the language that starts with it.

At startup AssociaGo checks the listed associations and removes those that no longer exist in the database in use, for example after switching to another database.

### From an earlier version: your personal account
Associations created with earlier versions used one password for everyone. At the first sign-in after the update the screen says so: enter that password as usual, then **Create your personal account** opens. Enter *Full name*, *Username* and a password of at least 10 characters, twice, and press **Create the account and sign in**. This first account is an administrator; from then on the old password opens nothing. The association's data stays where it is. You add the other people in **Settings › Users** (see 10.7).

### Password recovery
Press **Forgot password?** on the password screen. The procedure also opens by itself after two wrong attempts.

1. **Are these associations yours?** Choose the association and confirm with **Yes**.
2. Enter the **association's fiscal code** and press **Continue**.
3. Choose the administrator whose access you are recovering and enter the new password twice (at least 10 characters).
4. **Reset password** saves the new password and signs you in at once. Remembered sign-ins of that account are cancelled.

Recovery is for administrators only: with another role, ask an administrator for a provisional password. For an association still using the single password, step 3 asks only for the new password; after signing in you create your personal account.

> Recovery relies on the registered fiscal code. Anyone with access to the computer who knows the fiscal code can reset an administrator's password: protect the operating system account.

## 1.2 Interface

### Navigation
The sidebar groups the sections into *Overview*, *People*, *Activities*, *Administration*, *Governance* and *Support*. The button at the bottom collapses it to icons only, and expands it again. Also at the bottom you find the application version. In a narrow window or with a large zoom the sidebar shows icons only (the name appears when you point at one); in the narrowest windows the sidebar stays as icons and the button at its bottom opens it in full over the page; Esc or a click outside closes it. With the keyboard you move between items with the arrows, Home and End. The top bar shows where you are (association and section) above the page title. At the top of the sidebar you see the association you are working on; if you use more than one on this computer, **Switch association** takes you back to the sign-in screen to choose another one (in each you sign in with your account). On every page the action buttons stay on one row, with the main action first; when there is not enough room, the others move into the **More actions** menu (the button with three dots). In lists, while you search, the number of remaining rows appears next to the field (for example "3 of 12"); if the search finds nothing, **Clear filters** brings back the full list. Keyboard users can press Tab on opening to activate **Skip to content**.

### LibrePM
If LibrePM is also installed on the same computer, **Open LibrePM** appears under the association name: it starts LibrePM or brings it to the front. If LibrePM is not installed, the button does not appear. `associago://` links opened from LibrePM or other programs lead to the record they name, after you sign in.

### Function search (command palette)
Press **Find a function** in the top bar or <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> on macOS). Type the name of a section, or "New Member" to open the registration form directly. Use the arrows to move, Enter to open and Esc to close.

### Lists
The lists of members, the members register, volunteers, attendance, activities, events, assemblies, inventory and coupons, as well as finance transactions, issued certificates, messages and an event's participants, all work the same way:
- click a column heading to sort; a second click reverses the order. Members are sorted by surname, the register by number, events, assemblies, attendance, transactions, certificates and messages newest first;
- with more than 25 rows, choose at the bottom of the list how many rows to show per page (25, 50 or 100) and move between pages with the arrows;
- the name opens the record, from the keyboard too with <kbd>Tab</kbd> and <kbd>Enter</kbd>. The order and the page stay when you come back to the list.

### Light and dark theme
The sun/moon button in the top bar switches the theme and remembers it. You can also choose it in **Settings › General**: there the choice must be confirmed with **Save Preferences**.

### Profile menu
The circle with the initials, top right, shows your name, your role and the association. It contains:
- **My account**: your name, username, role and the change of your password (see 10.7);
- **Settings**;
- **App Info**: version, AGPLv3 license, disclaimers and the **Donate to support** button;
- **Logout**, which ends the session. If you had chosen *Keep me logged in*, that automatic login is removed.

### Connection to the data engine
AssociaGo uses a local engine that starts together with the application.
- If the engine does not respond at startup, a screen with **Retry** appears.
- If the connection drops while you work, the warning "Backend unavailable" appears with **Retry**. Reads are repeated, saves are not: before repeating a save, check whether it had already succeeded.

## 1.3 Dashboard

The **Dashboard** is the first page after login.

### Key indicators
Three cards, each with a link to its section:
1. **Active Members**: number of members with *active* status and number of new members in the current month. The status is the one recorded on the membership: the expiry date is not rechecked automatically.
2. **Treasury Balance**: income minus expenses recorded in Finance, with the current month's total income (green) and expenses (red).
3. **Upcoming Events**: future events that are not cancelled, with the name and date of the next one.

### Recent activity
Shows the last 5 operations: new members, payments, events. **View All** shows up to 20. The arrow next to each row opens the related section.

### Quick actions
- **Register New Member** opens the registration form.
- **Create Event** opens the new event form.
- **Record Payment** takes you to Finance.

If the data does not load, a message with **Retry** appears.

### Manual
This manual opens from the **User Manual** item in the sidebar and follows the interface language.

## 1.4 Installing and updating

Download AssociaGo only from the project's official releases page. For now the Windows and macOS packages are not digitally signed: the operating system does not recognise the publisher and shows a warning the first time you open them. This is expected; here is how to continue.

### Windows
1. Run the installer (`.exe`).
2. If **Windows protected your PC** appears, select **More info**.
3. Select **Run anyway**.

### macOS
1. Download the `.dmg` file (`arm64`, for Macs with Apple silicon, M1 or later; Intel Macs are not supported), open it and drag AssociaGo into the **Applications** folder.
2. Open AssociaGo. If macOS says it cannot verify the developer, select **Done** (or **OK**).
3. Open **System Settings › Privacy & Security**, scroll to the message about AssociaGo, select **Open Anyway** and confirm with your Mac password.

If macOS instead says that AssociaGo “is damaged and can't be opened”, open **Terminal**, run `xattr -cr /Applications/AssociaGo.app` and open the app again.

You only need to do this once: from then on AssociaGo opens normally. After an update the warning may appear once more.

### Linux
- **AppImage**: make the file executable (*Properties › Permissions* in the file's menu, or `chmod +x associago_v*.AppImage`) and run it.
- **Debian, Ubuntu and derivatives**: `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE and derivatives**: `sudo dnf install ./associago-desktop-*.x86_64.rpm` (on openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Updating
Install the new version over the existing one: your data and settings stay where they are. Before changing the structure of the database, AssociaGo saves a copy of it by itself.
