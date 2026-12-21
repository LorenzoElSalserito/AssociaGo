// Saves a file the backend sent (PDF, spreadsheet, CSV) under the name the backend gave it,
// or under the given name when it gave none.
export function saveBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = blob.fileName || fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoked later: the download reads the URL after the click returns.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}
