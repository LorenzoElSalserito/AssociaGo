// Preloaded in the main process: a system that never announces the first frame, as behind a locked screen.
const { app } = require('electron');

app.on('browser-window-created', (_event, window) => {
  const emit = window.emit;
  window.emit = (name, ...args) => (name === 'ready-to-show' ? false : emit.call(window, name, ...args));
});
