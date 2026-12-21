import React, { useMemo } from 'react';

/**
 * Shows user-written HTML (communications, certificate templates) in a
 * sandboxed iframe (TRD-SEC-046, RD-08): no scripts, no forms, no same-origin
 * access, so stored markup can never act inside the app. The backend already
 * stores a whitelisted subset; this is the second line of defence.
 */
const SafeHtmlPreview = ({ html, title, minHeight = 160, className = '', paper = false }) => {
  const srcDoc = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    // On paper (a printed document) the colours are those of the PDF in both themes; otherwise the theme's.
    const color = css.getPropertyValue(paper ? '--ag-color-on-paper' : '--text-color').trim();
    const link = css.getPropertyValue(paper ? '--ag-color-paper-accent' : '--primary-color').trim();
    const font = css.getPropertyValue('--bs-font-sans-serif').trim() || 'sans-serif';
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank">`
      + `<style>html,body{margin:0;background:transparent;color:${color};font:14px/1.5 ${font};overflow-wrap:anywhere}`
      + `body{padding:4px}a,.ag-merge{color:${link}}table{border-collapse:collapse}td,th{border:1px solid currentColor;padding:4px 6px}</style>`
      + `</head><body>${html || ''}</body></html>`;
  }, [html, paper]);

  return (
    <iframe
      className={`ag-safe-preview ${className}`}
      title={title}
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={srcDoc}
      style={{ width: '100%', minHeight, border: 0, resize: 'vertical' }}
    />
  );
};

export default SafeHtmlPreview;
