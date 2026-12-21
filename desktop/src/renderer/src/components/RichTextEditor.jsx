import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Dropdown, Form } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { Bold, Braces, Heading2, Italic, Link, List, ListOrdered, RemoveFormatting, Unlink } from 'lucide-react';

// Links may only point to web pages or e-mail addresses: the backend whitelist keeps nothing else.
const SAFE_URL = /^(https?:\/\/|mailto:)[^\s"<>]+$/i;
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * A small structured editor for communications and certificate templates (RD-08): headings, bold, italic, lists,
 * links and merge fields, instead of raw HTML. It writes plain HTML that the backend whitelist keeps (SafeHtml);
 * pasted text arrives without formatting. Keyboard: the toolbar is one tab stop with arrow keys (Alt+F10 reaches it
 * from the text), Ctrl+B and Ctrl+I format, Ctrl+K adds a link.
 */
export default function RichTextEditor({ id, label, value, onChange, fields = [], hint, placeholder, minHeight = 200 }) {
    const { t } = useTranslation();
    const editorRef = useRef(null);
    const toolbarRef = useRef(null);
    const lastHtml = useRef(null);
    const savedRange = useRef(null);
    const [active, setActive] = useState({});
    const [focusIndex, setFocusIndex] = useState(0);
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');
    const [linkInvalid, setLinkInvalid] = useState(false);
    const labelId = `${id}-label`;
    const hintId = `${id}-hint`;

    // The text follows the value only when it changes from outside: typing must not move the caret.
    useEffect(() => {
        const editor = editorRef.current;
        if (editor && (value || '') !== lastHtml.current) {
            editor.innerHTML = value || '';
            lastHtml.current = value || '';
        }
    }, [value]);

    const refresh = useCallback(() => {
        const editor = editorRef.current;
        const selection = document.getSelection();
        if (!editor || !selection?.rangeCount || !editor.contains(selection.anchorNode)) return;
        savedRange.current = selection.getRangeAt(0).cloneRange();
        const anchor = selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement;
        setActive({
            heading: /^h[1-6]$/i.test(document.queryCommandValue('formatBlock')),
            bold: document.queryCommandState('bold'),
            italic: document.queryCommandState('italic'),
            bullets: document.queryCommandState('insertUnorderedList'),
            numbers: document.queryCommandState('insertOrderedList'),
            link: Boolean(anchor?.closest('a') && editor.contains(anchor.closest('a'))),
        });
    }, []);

    useEffect(() => {
        document.addEventListener('selectionchange', refresh);
        return () => document.removeEventListener('selectionchange', refresh);
    }, [refresh]);

    const emit = () => {
        const editor = editorRef.current;
        const empty = !editor.textContent.trim() && !editor.querySelector('li, table');
        const html = empty ? '' : editor.innerHTML;
        lastHtml.current = html;
        onChange(html);
        refresh();
    };

    const restoreSelection = () => {
        const editor = editorRef.current;
        editor.focus();
        if (savedRange.current && editor.contains(savedRange.current.startContainer)) {
            const selection = document.getSelection();
            selection.removeAllRanges();
            selection.addRange(savedRange.current);
        }
    };

    const run = (command, argument) => {
        restoreSelection();
        document.execCommand('styleWithCSS', false, false);
        document.execCommand(command, false, argument);
        emit();
    };

    const openLink = () => {
        const anchor = savedRange.current?.startContainer?.parentElement?.closest?.('a');
        setLinkUrl(anchor?.getAttribute('href') || 'https://');
        setLinkInvalid(false);
        setLinkOpen(true);
    };

    const applyLink = () => {
        const url = linkUrl.trim();
        if (!SAFE_URL.test(url)) { setLinkInvalid(true); return; }
        setLinkOpen(false);
        restoreSelection();
        if (document.getSelection().isCollapsed) document.execCommand('insertHTML', false, `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
        else document.execCommand('createLink', false, url);
        emit();
    };

    const insertField = (token) => {
        restoreSelection();
        document.execCommand('insertText', false, token);
        emit();
        // The menu gives the focus back to its button as it closes: bring it back to the text, at the caret.
        setTimeout(restoreSelection, 0);
    };

    const tools = [
        { key: 'heading', icon: Heading2, label: t('editor.heading'), pressed: active.heading, action: () => run('formatBlock', active.heading ? 'p' : 'h2') },
        { key: 'bold', icon: Bold, label: t('editor.bold'), shortcut: 'Control+B', pressed: active.bold, action: () => run('bold') },
        { key: 'italic', icon: Italic, label: t('editor.italic'), shortcut: 'Control+I', pressed: active.italic, action: () => run('italic') },
        { key: 'bullets', icon: List, label: t('editor.bulletList'), pressed: active.bullets, action: () => run('insertUnorderedList') },
        { key: 'numbers', icon: ListOrdered, label: t('editor.numberedList'), pressed: active.numbers, action: () => run('insertOrderedList') },
        { key: 'link', icon: Link, label: t('editor.link'), shortcut: 'Control+K', action: openLink },
        { key: 'unlink', icon: Unlink, label: t('editor.removeLink'), disabled: !active.link, action: () => run('unlink') },
        { key: 'clear', icon: RemoveFormatting, label: t('editor.clearFormatting'), action: () => { run('removeFormat'); run('formatBlock', 'p'); } },
    ];

    // One tab stop for the toolbar; the arrow keys, Home and End move inside it (WAI-ARIA toolbar).
    const toolbarItems = () => [...toolbarRef.current.querySelectorAll('[data-tool]:not(:disabled)')];
    const onToolbarKeyDown = (event) => {
        const items = toolbarItems();
        const current = items.indexOf(document.activeElement);
        if (current < 0) return;
        const next = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: items.length - 1 }[event.key];
        if (next === undefined) {
            if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); editorRef.current.focus(); }
            return;
        }
        event.preventDefault();
        const target = items[(next + items.length) % items.length];
        setFocusIndex(Number(target.dataset.tool));
        target.focus();
    };

    const onEditorKeyDown = (event) => {
        if (event.altKey && event.key === 'F10') {
            event.preventDefault();
            (toolbarItems().find((item) => Number(item.dataset.tool) === focusIndex) || toolbarItems()[0])?.focus();
        } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            refresh();
            openLink();
        }
    };

    const onPaste = (event) => {
        event.preventDefault();
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
        emit();
    };

    return (
        <div className="ag-rte">
            <span id={labelId} className="form-label d-block" onClick={() => editorRef.current.focus()}>{label}</span>
            <div className="ag-rte-frame">
                <div ref={toolbarRef} className="ag-rte-toolbar" role="toolbar" aria-label={t('editor.toolbar')} aria-controls={id} onKeyDown={onToolbarKeyDown}>
                    {tools.map(({ key, icon: Icon, label: name, shortcut, pressed, disabled, action }, index) => (
                        <button key={key} type="button" className="ag-rte-btn" data-tool={index} tabIndex={index === focusIndex ? 0 : -1}
                            aria-label={name} title={name} aria-keyshortcuts={shortcut} aria-pressed={pressed === undefined ? undefined : Boolean(pressed)}
                            disabled={disabled} onMouseDown={(event) => event.preventDefault()} onClick={action} onFocus={() => setFocusIndex(index)}>
                            <Icon size={16} aria-hidden="true" />
                        </button>
                    ))}
                    {fields.length > 0 && (
                        <Dropdown className="ag-rte-fields">
                            <Dropdown.Toggle as="button" type="button" className="ag-rte-btn ag-rte-btn-text" data-tool={tools.length}
                                tabIndex={focusIndex === tools.length ? 0 : -1} onMouseDown={(event) => event.preventDefault()} onFocus={() => setFocusIndex(tools.length)}>
                                <Braces size={16} aria-hidden="true" /> {t('editor.insertField')}
                            </Dropdown.Toggle>
                            <Dropdown.Menu>
                                {fields.map(({ token, label: name }) => (
                                    <Dropdown.Item key={token} as="button" type="button" onClick={() => insertField(token)}>
                                        {name} <span className="ag-rte-token">{token}</span>
                                    </Dropdown.Item>
                                ))}
                            </Dropdown.Menu>
                        </Dropdown>
                    )}
                </div>
                {linkOpen && (
                    // Not a <form>: the editor often sits inside one. Enter applies, Esc cancels.
                    <div className="ag-rte-link" role="group" aria-label={t('editor.link')}>
                        <Form.Label htmlFor={`${id}-link`} className="mb-0">{t('editor.linkAddress')}</Form.Label>
                        <Form.Control id={`${id}-link`} type="url" size="sm" autoFocus value={linkUrl} isInvalid={linkInvalid}
                            aria-describedby={linkInvalid ? `${id}-link-error` : undefined}
                            onChange={(event) => { setLinkUrl(event.target.value); setLinkInvalid(false); }}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') { event.preventDefault(); applyLink(); }
                                if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setLinkOpen(false); restoreSelection(); }
                            }} />
                        <Button type="button" size="sm" onClick={applyLink}>{t('editor.applyLink')}</Button>
                        <Button type="button" size="sm" variant="outline-secondary" onClick={() => { setLinkOpen(false); restoreSelection(); }}>{t('common.cancel')}</Button>
                        {linkInvalid && <Form.Control.Feedback id={`${id}-link-error`} type="invalid" className="d-block w-100">{t('editor.linkInvalid')}</Form.Control.Feedback>}
                    </div>
                )}
                <div id={id} ref={editorRef} className="ag-rte-area" contentEditable suppressContentEditableWarning
                    role="textbox" aria-multiline="true" aria-labelledby={labelId} aria-describedby={hint ? hintId : undefined}
                    aria-placeholder={placeholder} data-placeholder={placeholder} tabIndex={0} style={{ minHeight }}
                    onInput={emit} onPaste={onPaste} onKeyDown={onEditorKeyDown} onKeyUp={refresh} onMouseUp={refresh} />
            </div>
            {hint && <Form.Text id={hintId} className="text-muted">{hint}</Form.Text>}
        </div>
    );
}
