import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { AVAILABLE_LANGUAGES, languageCode } from '../languages';

// Bootstrap Icons "globe2", drawn inline so the sign-in screen does not wait for an icon font.
const GLOBE = 'M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m7.5-6.923c-.67.204-1.335.82-1.887 1.855q-.215.403-.395.872c.705.157 1.472.257 2.282.287zM4.249 3.539q.214-.577.481-1.078a7 7 0 0 1 .597-.933A7 7 0 0 0 3.051 3.05q.544.277 1.198.49zM3.509 7.5c.036-1.07.188-2.087.436-3.008a9 9 0 0 1-1.565-.667A6.96 6.96 0 0 0 1.018 7.5zm1.4-2.741a12.3 12.3 0 0 0-.4 2.741H7.5V5.091c-.91-.03-1.783-.145-2.591-.332M8.5 5.09V7.5h2.99a12.3 12.3 0 0 0-.399-2.741c-.808.187-1.681.301-2.591.332zM4.51 8.5c.035.987.176 1.914.399 2.741A13.6 13.6 0 0 1 7.5 10.91V8.5zm3.99 0v2.409c.91.03 1.783.145 2.591.332.223-.827.364-1.754.4-2.741zm-3.282 3.696q.18.469.395.872c.552 1.035 1.218 1.65 1.887 1.855V11.91c-.81.03-1.577.13-2.282.287zm.11 2.276a7 7 0 0 1-.598-.933 9 9 0 0 1-.481-1.079 8.4 8.4 0 0 0-1.198.49 7 7 0 0 0 2.276 1.522zm-1.383-2.964A13.4 13.4 0 0 1 3.508 8.5h-2.49a6.96 6.96 0 0 0 1.362 3.675c.47-.258.995-.482 1.565-.667m6.728 2.964a7 7 0 0 0 2.275-1.521 8.4 8.4 0 0 0-1.197-.49 9 9 0 0 1-.481 1.078 7 7 0 0 1-.597.933M8.5 11.909v3.014c.67-.204 1.335-.82 1.887-1.855q.216-.403.395-.872A12.6 12.6 0 0 0 8.5 11.91zm3.555-.401c.57.185 1.095.409 1.565.667A6.96 6.96 0 0 0 14.982 8.5h-2.49a13.4 13.4 0 0 1-.437 3.008M14.982 7.5a6.96 6.96 0 0 0-1.362-3.675c-.47.258-.995.482-1.565.667.248.92.4 1.938.437 3.008zM11.27 2.461q.266.502.482 1.078a8.4 8.4 0 0 0 1.196-.49 7 7 0 0 0-2.275-1.52c.218.283.418.597.597.932m-.488 1.343a8 8 0 0 0-.395-.872C9.835 1.897 9.17 1.282 8.5 1.077V4.09c.81-.03 1.577-.13 2.282-.287z';

/**
 * Language choice before sign-in, as in LibrePM (suite rule): up to five languages fit as a row of code
 * buttons; from six on, one button (globe and current code) opens a menu of the languages under their own
 * names. Keyboard: arrows, Home and End move; a letter jumps to the next language starting with it;
 * Esc closes and returns to the button; Tab closes.
 */
export default function LanguageMenu({ onChange, languages = AVAILABLE_LANGUAGES }) {
    const { t, i18n } = useTranslation();
    const current = languageCode(i18n.resolvedLanguage || i18n.language);
    const currentLanguage = languages.find(language => language.code === current) ?? languages[0];
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const buttonRef = useRef(null);
    const itemsRef = useRef([]);
    const menuId = useId();

    useEffect(() => {
        if (open) itemsRef.current[active]?.focus();
    }, [open, active]);

    useEffect(() => {
        if (!open) return undefined;
        const closeOutside = event => {
            if (!buttonRef.current?.parentElement?.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', closeOutside);
        return () => document.removeEventListener('pointerdown', closeOutside);
    }, [open]);

    if (languages.length <= 5) {
        return (
            <div className="btn-group btn-group-sm lang-switch" role="group" aria-label={t('common.language')}>
                {languages.map(language => (
                    <button key={language.code} type="button" lang={language.code} aria-pressed={language.code === current}
                        aria-label={`${language.code.toUpperCase()} ${language.name}`} title={language.name}
                        className={`btn ${language.code === current ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => onChange(language.code)}>
                        {language.code.toUpperCase()}
                    </button>
                ))}
            </div>
        );
    }

    const openAt = index => { setActive(index); setOpen(true); };
    const close = focusButton => {
        setOpen(false);
        if (focusButton) buttonRef.current?.focus();
    };
    const choose = code => {
        onChange(code);
        close(true);
    };
    const currentIndex = Math.max(0, languages.findIndex(language => language.code === current));

    const onButtonKeyDown = event => {
        if (['ArrowDown', 'Enter', ' '].includes(event.key)) { event.preventDefault(); openAt(currentIndex); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); openAt(languages.length - 1); }
    };

    const onMenuKeyDown = event => {
        const last = languages.length - 1;
        const moves = { ArrowDown: active === last ? 0 : active + 1, ArrowUp: active === 0 ? last : active - 1, Home: 0, End: last };
        if (event.key in moves) { event.preventDefault(); setActive(moves[event.key]); return; }
        if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
        if (event.key === 'Tab') { close(false); return; }
        if (event.key.length === 1 && /\p{L}/u.test(event.key)) {
            // The next language after the current one whose name starts with the letter; pressing it again cycles.
            const letter = event.key.toLocaleLowerCase();
            const order = languages.map((_, offset) => (active + 1 + offset) % languages.length);
            const next = order.find(index => languages[index].name.toLocaleLowerCase().startsWith(letter));
            if (next !== undefined) { event.preventDefault(); setActive(next); }
        }
    };

    return (
        <div className="lang-switch jl-lang-menu">
            <button ref={buttonRef} type="button" className="btn btn-outline-primary jl-lang-button"
                aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
                aria-label={t('common.languageCurrent', { name: currentLanguage.name, code: currentLanguage.code.toUpperCase() })}
                onClick={() => (open ? close(false) : openAt(currentIndex))} onKeyDown={onButtonKeyDown}>
                <svg className="jl-lang-globe" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d={GLOBE} /></svg>
                <span>{currentLanguage.code.toUpperCase()}</span>
            </button>
            {open && (
                <ul id={menuId} role="menu" aria-label={t('common.language')} className="jl-lang-list" onKeyDown={onMenuKeyDown}>
                    {languages.map((language, index) => (
                        <li key={language.code} role="none">
                            <button ref={node => { itemsRef.current[index] = node; }} type="button" role="menuitemradio"
                                aria-checked={language.code === current} lang={language.code} tabIndex={index === active ? 0 : -1}
                                className="jl-lang-item" onClick={() => choose(language.code)}>
                                <span>{language.name}</span>
                                {language.code === current && <Check size={16} aria-hidden="true" />}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
