import React, { useEffect, useId, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { Settings, Info, FolderOpen, Upload, User, LogOut } from "lucide-react";
import { useTranslation } from 'react-i18next';
import { DONATION_URL } from '../support';

const ICONS = {
    "bi-gear": Settings,
    "bi-info-circle": Info,
    "bi-folder2-open": FolderOpen,
    "bi-box-arrow-up": Upload,
    "bi-person-badge": User,
    "bi-person": User,
    "bi-box-arrow-right": LogOut,
};

/**
 * Profile menu of the header: the WAI-ARIA menu button pattern (B-44, AUD-16).
 * Enter, Space or ArrowDown open it on the first item, ArrowUp on the last; arrows,
 * Home and End move between items; Escape closes it and gives the focus back to the
 * avatar; Tab or a click outside closes it. "App info" opens a real dialog.
 */
export default function ProfileMenu({ initials = "U", title, subtitle, items = [] }) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [showInfoModal, setShowInfoModal] = useState(false);
    const [appVersion, setAppVersion] = useState('');
    const menuRef = useRef(null);
    const buttonRef = useRef(null);
    const itemRefs = useRef([]);
    const focusOnOpen = useRef(0);
    const menuId = useId();
    const buttonId = useId();
    const actions = items.filter((item) => item.type !== "sep");

    useEffect(() => {
        if (!isOpen) return undefined;
        const handlePointerDown = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handlePointerDown);
        return () => document.removeEventListener("mousedown", handlePointerDown);
    }, [isOpen]);

    useEffect(() => {
        if (isOpen) itemRefs.current[focusOnOpen.current]?.focus();
    }, [isOpen]);

    useEffect(() => {
        window.api?.getAppVersion?.().then(setAppVersion);
    }, []);

    const open = (index) => {
        focusOnOpen.current = index;
        setIsOpen(true);
    };

    const close = (returnFocus) => {
        setIsOpen(false);
        if (returnFocus) buttonRef.current?.focus();
    };

    const handleButtonKeyDown = (event) => {
        if (event.key === "ArrowDown") { event.preventDefault(); open(0); }
        if (event.key === "ArrowUp") { event.preventDefault(); open(actions.length - 1); }
    };

    const handleMenuKeyDown = (event) => {
        const current = itemRefs.current.indexOf(document.activeElement);
        const last = actions.length - 1;
        const moveTo = (index) => { event.preventDefault(); itemRefs.current[index]?.focus(); };
        switch (event.key) {
            case "ArrowDown": moveTo(current >= last ? 0 : current + 1); break;
            case "ArrowUp": moveTo(current <= 0 ? last : current - 1); break;
            case "Home": moveTo(0); break;
            case "End": moveTo(last); break;
            case "Escape": event.preventDefault(); close(true); break;
            case "Tab": close(false); break;
            default: break;
        }
    };

    const handleItemClick = (item) => {
        close(true);
        if (item.id === 'info') {
            setShowInfoModal(true);
            return;
        }
        item.onClick?.();
    };

    return (
        <div className="profile-menu" ref={menuRef}>
            <button
                ref={buttonRef}
                id={buttonId}
                type="button"
                className="profile-avatar"
                onClick={() => (isOpen ? close(false) : open(0))}
                onKeyDown={handleButtonKeyDown}
                title={title}
                aria-label={`${t("navigation.profile")} ${initials}`}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-controls={isOpen ? menuId : undefined}
            >
                {initials}
            </button>

            {isOpen && (
                <div className="profile-dropdown">
                    <div className="profile-dropdown-header">
                        <div className="profile-dropdown-avatar" aria-hidden="true">{initials}</div>
                        <div className="profile-dropdown-info">
                            <div className="profile-dropdown-title">{title}</div>
                            {subtitle && <div className="profile-dropdown-subtitle">{subtitle}</div>}
                        </div>
                    </div>
                    <hr className="dropdown-divider" />
                    <div id={menuId} role="menu" aria-labelledby={buttonId} className="profile-dropdown-items" onKeyDown={handleMenuKeyDown}>
                        {items.map((item, index) => {
                            if (item.type === "sep") return <hr key={`sep-${index}`} role="separator" className="dropdown-divider" />;
                            const position = actions.indexOf(item);
                            const Icon = ICONS[item.icon];
                            return (
                                <button
                                    key={item.id || index}
                                    ref={(element) => { itemRefs.current[position] = element; }}
                                    type="button"
                                    role="menuitem"
                                    tabIndex={-1}
                                    className={`profile-dropdown-item ${item.danger ? "text-danger" : ""}`}
                                    onClick={() => handleItemClick(item)}
                                >
                                    {Icon && <Icon size={16} aria-hidden="true" />}
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            <Modal show={showInfoModal} onHide={() => setShowInfoModal(false)} centered aria-labelledby="ag-app-info-title">
                <Modal.Header closeButton closeLabel={t('common.close')}>
                    <Modal.Title id="ag-app-info-title">{t('common.appInfo')}</Modal.Title>
                </Modal.Header>
                <Modal.Body className="text-center">
                    <p className="ag-app-info-name">AssociaGo</p>
                    <p className="text-muted mb-3">{t('common.version')} {appVersion}</p>
                    <p className="mb-1">Copyright © Lorenzo De Marco (Lorenzo DM)</p>
                    <p className="mb-3 text-muted small">{t('common.license')}: AGPLv3</p>
                    <p className="mb-3">
                        <a href="https://www.lorenzodm.it" target="_blank" rel="noopener noreferrer" className="text-decoration-none d-inline-block py-1">www.lorenzodm.it</a>
                    </p>
                    <a className="btn btn-primary mb-3" data-testid="donate-app-info" href={DONATION_URL} target="_blank" rel="noopener noreferrer">
                        {t('common.donateToSupport')}
                    </a>
                    {/* RD-12, DESIGN_BRIEF §8.6: canonical notice, neutral style, never a yellow alert. */}
                    <p className="ag-app-info-notice">
                        <strong>{t('about.appInfoNoticeLabel')}:</strong> {t('about.appInfoNotice')}
                    </p>
                </Modal.Body>
                <Modal.Footer>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setShowInfoModal(false)}>{t('common.close')}</button>
                </Modal.Footer>
            </Modal>
        </div>
    );
}
