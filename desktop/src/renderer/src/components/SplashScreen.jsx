import Logo from "../assets/brand-mark.png";
import { useTranslation } from 'react-i18next';

/**
 * Transition screen inside the app (start, sign-out, reload, waiting for the service).
 * Same look as the startup window and as LibrePM's: the rail's navy field, the logo on its white tile,
 * the name, a small loader and one status line. With onRetry the loader gives way to a Retry button.
 */
export default function SplashScreen({ message, onRetry }) {
    const { t } = useTranslation();
    return (
        <div className="ag-transition">
            <img className="ag-transition-mark" src={Logo} alt="" />
            <p className="ag-transition-name">AssociaGo</p>
            {!onRetry && <span className="ag-transition-loader" aria-hidden="true" />}
            <p className="ag-transition-status" role="status">{message || t("common.loading")}</p>
            {onRetry && <button type="button" className="btn btn-light" onClick={onRetry}>{t("common.retry")}</button>}
        </div>
    );
}
