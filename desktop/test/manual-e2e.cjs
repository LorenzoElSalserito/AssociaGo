require('./lib/virtual-display.cjs').moveToVirtualDisplay();
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

const waitFor = async (window, expression, timeoutMs = 10000) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        if (await window.webContents.executeJavaScript(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Timeout waiting for: ${expression}`);
};

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
    const window = new BrowserWindow({ show: false, webPreferences: { contextIsolation: true } });
    const renderer = path.join(__dirname, '..', 'out', 'renderer', 'manual-e2e.html');

    try {
        await window.loadFile(renderer);
        await waitFor(window, `document.querySelector('.markdown-body h2')?.textContent?.trim().length > 0`);

        const firstChapter = await window.webContents.executeJavaScript(
            `document.querySelector('.markdown-body h2').textContent.trim()`
        );
        if (!firstChapter.toLowerCase().includes('associago')) {
            throw new Error(`Unexpected first chapter heading: ${firstChapter}`);
        }

        // The app gives the page its main heading: a second one in the chapter would confuse a screen reader.
        const mainHeadings = await window.webContents.executeJavaScript(`document.querySelectorAll('.markdown-body h1').length`);
        if (mainHeadings !== 0) {
            throw new Error(`The chapter has ${mainHeadings} main headings of its own`);
        }

        const keys = await window.webContents.executeJavaScript(
            `({ shown: document.querySelectorAll('.markdown-body kbd').length, raw: document.querySelector('.markdown-body').textContent.includes('<kbd>') })`
        );
        if (!keys.shown || keys.raw) {
            throw new Error(`The keys of the first chapter are not drawn as keys: ${JSON.stringify(keys)}`);
        }

        await window.webContents.executeJavaScript(
            `document.querySelectorAll('.list-group-item')[1].click()`
        );
        await waitFor(window, `document.querySelector('.markdown-body h2')?.textContent?.includes('Gestione soci')`);

        const secondChapter = await window.webContents.executeJavaScript(
            `document.querySelector('.markdown-body h2').textContent.trim()`
        );
        console.log(JSON.stringify({ firstChapter, secondChapter, result: 'PASS' }));
        app.exit(0);
    } catch (error) {
        console.error(error.stack || error.message);
        app.exit(1);
    }
});
