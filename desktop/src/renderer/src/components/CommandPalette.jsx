import React, { useEffect, useId, useRef, useState } from 'react';
import { Modal, Form } from 'react-bootstrap';
import { Search, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Command palette (Ctrl/⌘ K): jump to any page or start a frequent action.
 * The WAI-ARIA combobox pattern (B-44, AUD-16): the field owns a listbox and announces the
 * highlighted option through aria-activedescendant, so the focus never leaves the field.
 */
export default function CommandPalette({ shell, isOpen, onClose }) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef(null);
    const listId = useId();
    const hintId = useId();

    const commands = [
        ...shell.pages.map(page => ({ ...page, action: () => shell.navigate(page.id) })),
        { id: 'new-member', label: t('common.newMember'), action: () => shell.openModal('member-form', {
            associationId: shell.currentAssociationId, associationType: shell.currentAssociation?.tipo
        }) }
    ];
    const needle = query.toLowerCase();
    const filteredCommands = commands.filter(cmd => cmd.label.toLowerCase().includes(needle));
    const optionId = (index) => `${listId}-option-${index}`;
    const activeId = filteredCommands.length ? optionId(selectedIndex) : undefined;

    useEffect(() => { setSelectedIndex(0); }, [query]);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
        }
    }, [isOpen]);

    useEffect(() => {
        if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
    }, [activeId]);

    const run = (command) => {
        command.action();
        onClose();
    };

    const handleKeyDown = (event) => {
        if (!filteredCommands.length) return;
        const last = filteredCommands.length - 1;
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setSelectedIndex(prev => (prev >= last ? 0 : prev + 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setSelectedIndex(prev => (prev <= 0 ? last : prev - 1));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            run(filteredCommands[selectedIndex]);
        }
    };

    return (
        <Modal show={isOpen} onHide={onClose} onEntered={() => inputRef.current?.focus()} centered size="lg"
            className="command-palette-modal" aria-label={t('navigation.search')}>
            <Modal.Body className="p-0">
                <div className="ag-palette-field">
                    <Search size={20} className="text-muted" aria-hidden="true" />
                    <Form.Control
                        ref={inputRef}
                        role="combobox"
                        aria-label={t('navigation.search')}
                        aria-expanded={filteredCommands.length > 0}
                        aria-controls={listId}
                        aria-activedescendant={activeId}
                        aria-autocomplete="list"
                        aria-describedby={hintId}
                        type="text"
                        placeholder={t('common.typeACommandOrSearch')}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={handleKeyDown}
                        className="border-0 shadow-none p-0 fs-5"
                        autoComplete="off"
                    />
                    <kbd className="ag-palette-key" aria-hidden="true">{t('palette.escKey')}</kbd>
                    <span id={hintId} className="visually-hidden">{t('palette.instructions')}</span>
                </div>

                <div id={listId} role="listbox" aria-label={t('palette.results')} className="command-list">
                    {filteredCommands.map((cmd, index) => {
                        const selected = index === selectedIndex;
                        return (
                            // The keyboard drives the options from the field (aria-activedescendant); clicks pick them directly.
                            <div
                                key={cmd.id}
                                id={optionId(index)}
                                role="option"
                                aria-selected={selected}
                                data-command-id={cmd.id}
                                className={`ag-palette-option ${selected ? 'active' : ''}`}
                                onClick={() => run(cmd)}
                                onMouseEnter={() => setSelectedIndex(index)}
                            >
                                <ArrowRight size={16} aria-hidden="true" />
                                <span className="fw-medium">{cmd.label}</span>
                                {selected && <kbd className="ag-palette-key ms-auto" aria-hidden="true">{t('palette.enterKey')}</kbd>}
                            </div>
                        );
                    })}
                </div>
                {/* Mounted all the time, so screen readers hear the text when it appears. */}
                <p className={filteredCommands.length === 0 ? 'ag-palette-empty' : 'visually-hidden'} role="status">
                    {filteredCommands.length === 0 ? t('common.noCommandsFound') : ''}
                </p>
            </Modal.Body>
        </Modal>
    );
}
