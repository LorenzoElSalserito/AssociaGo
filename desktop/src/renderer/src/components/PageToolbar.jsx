import React, { useLayoutEffect, useRef, useState } from 'react';
import { Button, Dropdown } from 'react-bootstrap';
import { MoreHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * View actions of a page (shell grammar §2.2): the primary action first, at most `maxSecondary`
 * secondary actions beside it, the rest in a "More actions" menu. When the row has no room the
 * trailing secondary actions move into the menu too, so the actions never wrap onto two lines.
 *
 * actions: [{ id, label, icon: LucideIcon, onClick, primary?, variant?, disabled?, testId? }],
 * falsy entries are skipped so callers can write `cond && {...}`.
 */
export default function PageToolbar({ actions, maxSecondary = 2 }) {
    const { t } = useTranslation();
    const ref = useRef(null);
    const list = actions.filter(Boolean);
    const primary = list.filter(action => action.primary);
    const secondary = list.filter(action => !action.primary);
    const widest = Math.min(maxSecondary, secondary.length);
    const [fit, setFit] = useState(widest);
    const [room, setRoom] = useState(0);

    // Start again from the widest layout whenever the space or the actions change…
    useLayoutEffect(() => { setFit(widest); }, [room, widest]);
    // …then give up one secondary action at a time until the row fits (all before paint).
    useLayoutEffect(() => {
        const element = ref.current;
        if (element && fit > 0 && element.scrollWidth > element.clientWidth + 1) {
            setFit(value => value - 1);
        }
    });
    // Watch the heading row, whose width does not depend on how many actions are shown.
    useLayoutEffect(() => {
        const row = ref.current?.parentElement;
        if (!row || typeof ResizeObserver === 'undefined') {
            return undefined;
        }
        const observer = new ResizeObserver(([entry]) => setRoom(Math.round(entry.contentRect.width)));
        observer.observe(row);
        return () => observer.disconnect();
    }, []);

    const shown = secondary.slice(0, fit);
    const overflow = secondary.slice(fit);
    const button = action => {
        const Icon = action.icon;
        return (
            <Button key={action.id} type="button" variant={action.variant || (action.primary ? 'primary' : 'outline-secondary')}
                className="d-flex align-items-center" onClick={action.onClick} disabled={action.disabled} data-testid={action.testId}>
                {Icon && <Icon size={18} className="me-2" aria-hidden="true" />}
                {action.label}
            </Button>
        );
    };

    return (
        <div ref={ref} className="ag-page-toolbar" role="group" aria-label={t('toolbar.label')}>
            {primary.map(button)}
            {shown.map(button)}
            {overflow.length > 0 && (
                <Dropdown align="end">
                    <Dropdown.Toggle variant="outline-secondary" className="ag-overflow-toggle" aria-label={t('toolbar.more')} title={t('toolbar.more')}>
                        <MoreHorizontal size={18} aria-hidden="true" />
                    </Dropdown.Toggle>
                    <Dropdown.Menu role="menu" aria-label={t('toolbar.more')}>
                        {overflow.map(action => {
                            const Icon = action.icon;
                            return (
                                <Dropdown.Item key={action.id} as="button" type="button" role="menuitem" onClick={action.onClick}
                                    disabled={action.disabled} data-testid={action.testId} className="d-flex align-items-center gap-2">
                                    {Icon && <Icon size={16} aria-hidden="true" />}
                                    {action.label}
                                </Dropdown.Item>
                            );
                        })}
                    </Dropdown.Menu>
                </Dropdown>
            )}
        </div>
    );
}
