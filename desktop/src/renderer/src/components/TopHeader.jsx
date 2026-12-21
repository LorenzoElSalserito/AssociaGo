import { useTranslation } from 'react-i18next';

/**
 * Command bar (suite §Shell §2.2): the breadcrumb leads to the single h1 of the view;
 * global actions sit on the right. Navigation stays in the rail at every width.
 */
export default function TopHeader({ title, trail = [], actions, scrolled = false }) {
    const { t } = useTranslation();
    const crumbs = trail.filter(Boolean);
    return (
        <header className={`top-header ${scrolled ? 'is-scrolled' : ''}`}>
            <div className="top-header-lead">
                <div className="top-header-title">
                    {crumbs.length > 0 && <nav className="ag-breadcrumb" aria-label={t('navigation.breadcrumb')}>
                        <ol>{crumbs.map((crumb, index) => <li key={index} title={crumb}>{crumb}</li>)}</ol>
                    </nav>}
                    <h1 tabIndex={-1}>{title}</h1>
                </div>
            </div>
            <div className="top-header-actions">{actions}</div>
        </header>
    );
}
