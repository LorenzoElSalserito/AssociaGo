// WebDAV presets of the suite contract (same ids and addresses in LibrePM). Brand names, not translated.
export const WEBDAV_PRESETS = [
    { id: 'nextcloud', label: 'Nextcloud', url: 'https://<server>/remote.php/dav/files/<user>/' },
    { id: 'owncloud', label: 'ownCloud', url: 'https://<server>/remote.php/webdav/' },
    { id: 'pcloud', label: 'pCloud (EU)', url: 'https://ewebdav.pcloud.com/' },
    { id: 'pcloud-us', label: 'pCloud (US)', url: 'https://webdav.pcloud.com/' },
    { id: 'koofr', label: 'Koofr', url: 'https://app.koofr.net/dav/Koofr/' },
    { id: 'kdrive', label: 'Infomaniak kDrive', url: 'https://<kDrive id>.connect.kdrive.infomaniak.com/' },
    { id: 'yandex', label: 'Yandex Disk', url: 'https://webdav.yandex.com/' },
    { id: 'magentacloud', label: 'MagentaCLOUD', url: 'https://magentacloud.de/remote.php/webdav/' },
    { id: 'storagebox', label: 'Hetzner Storage Box', url: 'https://<user>.your-storagebox.de/' },
    { id: 'nas', label: 'Synology / QNAP / NAS', url: 'https://<nas>:<port>/' },
    { id: 'custom', label: null, url: '' },
];
