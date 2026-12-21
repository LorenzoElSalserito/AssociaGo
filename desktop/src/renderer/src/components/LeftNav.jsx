import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from 'react-i18next';
import {
    LayoutDashboard,
    ArrowLeftRight,
    Users,
    Settings,
    ChevronLeft,
    ChevronRight,
    BookOpen,
    ClipboardList,
    Package,
    UserCheck,
    FileText,
    PiggyBank,
    Award,
    Upload,
    Mail,
    DoorOpen,
    Banknote,
    BarChart3,
    CheckSquare,
    NotebookText,
    Shapes,
    CalendarDays,
    Ticket,
    Wallet,
    Heart
} from "lucide-react";
import AppIcon from "../assets/brand-mark.png";
import PeerIcon from "../assets/librepm-mark.png";
import { NAV_GROUPS } from "../navigation";

const RAIL_QUERY = "(max-width: 1023.98px)";
const DRAWER_QUERY = "(max-width: 599.98px)";

function useMedia(query) {
    const [matches, setMatches] = useState(() => window.matchMedia?.(query).matches ?? false);
    useEffect(() => {
        const list = window.matchMedia?.(query);
        if (!list) return undefined;
        const update = () => setMatches(list.matches);
        update();
        list.addEventListener("change", update);
        return () => list.removeEventListener("change", update);
    }, [query]);
    return matches;
}

/**
 * The rail (suite §Shell §2.1, same as LibrePM): a flat navy field. Below 1024 px it shows icons only
 * unless the user expands it; below 600 px it stays as icons and its own expand button opens it in full
 * over the content (backdrop, focus kept inside, Escape closes and returns to the button).
 * Up/Down, Home and End move between destinations; the current one carries a gold bar and aria-current,
 * never colour alone.
 */
export default function LeftNav({ items, activeId, onSelect, onSupport, context, peer }) {
    const { t } = useTranslation();
    const narrow = useMedia(RAIL_QUERY);
    const drawer = useMedia(DRAWER_QUERY);
    const [userCollapsed, setUserCollapsed] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [appVersion, setAppVersion] = useState('');
    const navRef = useRef(null);
    const toggleRef = useRef(null);

    // A new width class resets the user's choice: the rail follows the window again.
    useEffect(() => { setUserCollapsed(null); setDrawerOpen(false); }, [narrow, drawer]);
    const overlay = drawer && drawerOpen;
    const collapsed = drawer ? !drawerOpen : (userCollapsed ?? narrow);
    const closeDrawer = () => { setDrawerOpen(false); toggleRef.current?.focus(); };

    useEffect(() => {
        if (window.api?.getAppVersion) {
            window.api.getAppVersion().then(v => setAppVersion(v));
        }
    }, []);

    useEffect(() => {
        if (!overlay) return;
        (navRef.current?.querySelector('[aria-current="page"]') || navRef.current?.querySelector('.jl-nav-link'))?.focus();
    }, [overlay]);

    const groups = useMemo(() => NAV_GROUPS
        .map(group => ({ ...group, items: group.ids.map(id => items.find(item => item.id === id)).filter(Boolean) })), [items]);

    const onKeyDown = (event) => {
        if (overlay && event.key === 'Escape') { event.preventDefault(); closeDrawer(); return; }
        const links = [...(navRef.current?.querySelectorAll('.jl-nav-link') || [])];
        const index = links.indexOf(document.activeElement);
        if (overlay && event.key === 'Tab') {
            const focusable = [...navRef.current.querySelectorAll('button:not([disabled])')];
            const first = focusable[0], last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            return;
        }
        if (index < 0) return;
        const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: links.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        links[(next + links.length) % links.length].focus();
    };

    const select = (id) => {
        onSelect(id);
        if (overlay) setDrawerOpen(false);
    };

    const renderIcon = (iconName) => {
        switch (iconName) {
            case "bi-speedometer2": return <LayoutDashboard size={20} />;
            case "bi-people": return <Users size={20} />;
            case "bi-gear": return <Settings size={20} />;
            case "bi-card-checklist": return <ClipboardList size={20} />;
            case "bi-journal-text": return <NotebookText size={20} />;
            case "bi-box-seam": return <Package size={20} />;
            case "bi-person-check": return <UserCheck size={20} />;
            case "bi-file-text": return <FileText size={20} />;
            case "bi-piggy-bank": return <PiggyBank size={20} />;
            case "bi-award": return <Award size={20} />;
            case "bi-upload": return <Upload size={20} />;
            case "bi-door-open": return <DoorOpen size={20} />;
            case "bi-banknote": return <Banknote size={20} />;
            case "bi-bar-chart": return <BarChart3 size={20} />;
            case "bi-check2-square": return <CheckSquare size={20} />;
            case "bi-ticket-perforated": return <Ticket size={20} />;
            case "bi-shapes": return <Shapes size={20} />;
            case "bi-calendar-event": return <CalendarDays size={20} />;
            case "bi-wallet": return <Wallet size={20} />;
            case "bi-envelope": return <Mail size={20} />;
            case "bi-book": return <BookOpen size={20} />;
            default: return <LayoutDashboard size={20} />;
        }
    };

    return (
        <>
        {/* Overlay below 600 px: a spacer keeps the icon rail's room, so the page does not jump. */}
        {overlay && <><div className="jl-rail-spacer" aria-hidden="true" /><div className="jl-rail-backdrop" aria-hidden="true" onClick={() => setDrawerOpen(false)} /></>}
        <nav ref={navRef} aria-label={t("navigation.main")} onKeyDown={onKeyDown}
            className={`jl-sidebar ${collapsed ? "collapsed" : ""} ${overlay ? "is-overlay" : ""}`}>
            <div className="jl-sidebar-header">
                <div className="jl-logo">
                    {/* The original colour mark on a small white tile, as in LibrePM (owner's choice). */}
                    <span className="jl-logo-tile"><img src={AppIcon} alt="" className="jl-logo-img" /></span>
                    {collapsed ? <span className="visually-hidden">AssociaGo</span> : <span className="jl-logo-text">AssociaGo</span>}
                </div>
            </div>

            {/* Context (shell grammar §2.1): the association being worked on; switching goes back to sign-in,
                because each association has its own password. Collapsed, the breadcrumb carries the name. */}
            {!collapsed && context?.name && <div className="jl-context">
                <span className="jl-context-label">{t("navigation.context")}</span>
                <span className="jl-context-name">{context.name}</span>
                {context.onSwitch && <button type="button" className="jl-context-switch" onClick={context.onSwitch}>
                    <ArrowLeftRight size={14} aria-hidden="true" />{t("navigation.switchContext")}
                </button>}
                {/* The suite's other app, only when it is installed (owner, 2026-12-12). */}
                {peer && <button type="button" className="jl-peer-open" onClick={peer.onOpen}>
                    <span className="jl-peer-tile"><img src={PeerIcon} alt="" /></span>{t("suite.openPeer")}
                </button>}
            </div>}

            <div className="jl-nav-container">
                {groups.map(group => <div className="jl-nav-group" key={group.label}>
                <h2 className="jl-nav-heading">{t(group.label)}</h2>
                <ul className="jl-nav-list">
                    {group.items.map((item) => (
                        <li key={item.id} className="jl-nav-item">
                            <button
                                type="button"
                                data-nav-id={item.id}
                                aria-label={item.label}
                                aria-current={activeId === item.id ? "page" : undefined}
                                className={`jl-nav-link ${activeId === item.id ? "active" : ""}`}
                                onClick={() => select(item.id)}
                                title={collapsed ? item.label : undefined}
                            >
                                <span className="jl-nav-icon-wrapper" aria-hidden="true">
                                    {renderIcon(item.icon)}
                                </span>
                                {!collapsed && <span className="jl-nav-label">{item.label}</span>}
                            </button>
                        </li>
                    ))}
                </ul>
                </div>)}
            </div>

            <div className="jl-sidebar-footer">
                {/* On demand, any time: the same appeal the monthly reminder opens; it does not change that cadence. */}
                {onSupport && <button type="button" className="jl-support-trigger" data-testid="support-trigger" onClick={onSupport}
                    title={t('support.trigger')} aria-label={t('support.trigger')}>
                    <Heart size={16} aria-hidden="true" />
                    {!collapsed && <span>{t('support.trigger')}</span>}
                </button>}
                <button
                    ref={toggleRef}
                    type="button"
                    className="jl-collapse-btn"
                    aria-expanded={!collapsed}
                    aria-label={t(collapsed ? "navigation.expand" : "navigation.collapse")}
                    title={t(collapsed ? "navigation.expand" : "navigation.collapse")}
                    onClick={() => drawer ? setDrawerOpen(!drawerOpen) : setUserCollapsed(!collapsed)}
                >
                    {collapsed ? <ChevronRight size={18} aria-hidden="true" /> : <ChevronLeft size={18} aria-hidden="true" />}
                </button>

                {!collapsed && (
                    <div className="jl-sidebar-branding">
                        <small>AssociaGo {appVersion ? `v${appVersion}` : ''}</small>
                    </div>
                )}
            </div>
        </nav>
        </>
    );
}
