// The privacy notice template is the same file in AssociaGo and LibrePM
// (desktop/scripts/privacy-template, SHA-256 checked by the tests).
export const PRIVACY_TEMPLATE_PATH = 'templates/informativa-privacy-modello.odt';
const ACK_PREFIX = 'associago_privacy_notice_ack_';

/** When the user acknowledged the duty for this association (ISO time), or null. */
export const privacyAcknowledgedAt = (associationId) => {
    try { return localStorage.getItem(ACK_PREFIX + (associationId ?? 'installation')); } catch { return null; }
};

export const recordAcknowledgement = (associationId) => {
    try { localStorage.setItem(ACK_PREFIX + (associationId ?? 'installation'), new Date().toISOString()); } catch { /* not blocking */ }
};

/** Downloads the bundled .odt template through a blob, like every other file of the app. */
export async function downloadPrivacyTemplate(fileName) {
    const response = await fetch(new URL(PRIVACY_TEMPLATE_PATH, document.baseURI).toString());
    if (!response.ok) throw new Error(String(response.status));
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}
