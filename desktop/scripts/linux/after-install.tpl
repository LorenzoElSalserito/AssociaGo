#!/bin/sh
# Runs after the files are in place, for the deb and for the rpm. The rpm runs it again when the transaction
# ends (%posttrans): on upgrade RPM calls the removal script of the old version after this one.
set -e
folder='/opt/${sanitizedProductName}'
program='${executable}'
stage='files'

# Until 0.2.27 the program and its package were called "$program-desktop": the command, the AppArmor profile and the
# disabled autostart entry leave with the update.
old="$program-desktop"
if command -v update-alternatives >/dev/null 2>&1; then
    # On an RPM update (1 or 2; dpkg passes "configure") the removal script of that version runs after this one. It withdraws the command by a path
    # nobody registered, and Fedora then calls the whole update failed: this entry is there for it to withdraw. At the
    # end it is gone in any case.
    update-alternatives --remove "$old" "/usr/bin/$old" >/dev/null 2>&1 || true
    if [ "$stage" = 'files' ] && [ "$1" != configure ] && [ -L "/usr/bin/$old" ]; then
        update-alternatives --install "/usr/bin/$old" "$old" "/usr/bin/$old" 1 >/dev/null 2>&1 || true
    fi
    update-alternatives --remove "$old" "$folder/$old" >/dev/null 2>&1 || true
fi
if [ -L "/usr/bin/$old" ]; then rm -f "/usr/bin/$old"; fi
rm -f "/etc/xdg/autostart/$old.desktop"
if [ -f "/etc/apparmor.d/$old" ]; then
    if ! ischroot 2>/dev/null && command -v apparmor_parser >/dev/null 2>&1; then
        apparmor_parser --remove "/etc/apparmor.d/$old" 2>/dev/null || true
    fi
    rm -f "/etc/apparmor.d/$old"
fi

if command -v update-alternatives >/dev/null 2>&1; then
    if [ -L "/usr/bin/$program" ] && [ "$(readlink "/usr/bin/$program")" != "/etc/alternatives/$program" ]; then
        rm -f "/usr/bin/$program"
    fi
    update-alternatives --install "/usr/bin/$program" "$program" "$folder/$program" 100
else
    ln -sfn "$folder/$program" "/usr/bin/$program"
fi

# Chromium isolates its processes with user namespaces. Ubuntu 23.10 and later grant them only to programs
# with an AppArmor profile; where namespaces are off altogether, the setuid helper takes over.
chmod 4755 "$folder/chrome-sandbox"
profile="$folder/resources/apparmor-profile"
if command -v apparmor_status >/dev/null 2>&1 && apparmor_status --enabled 2>/dev/null \
    && apparmor_parser --skip-kernel-load --debug "$profile" >/dev/null 2>&1; then
    cp -f "$profile" "/etc/apparmor.d/$program"
    if ! ischroot 2>/dev/null; then
        apparmor_parser --replace --write-cache --skip-read-cache "/etc/apparmor.d/$program" || true
    fi
fi

if command -v update-mime-database >/dev/null 2>&1; then update-mime-database /usr/share/mime || true; fi
if command -v update-desktop-database >/dev/null 2>&1; then update-desktop-database /usr/share/applications || true; fi
