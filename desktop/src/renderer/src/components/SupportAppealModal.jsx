import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { ExternalLink, HeartHandshake, ShieldCheck, WifiOff, Wrench, X } from 'lucide-react';
import AppIcon from '../assets/brand-mark.png';
import { DONATION_TIERS, donationUrl } from '../support';

/**
 * Appeal to support the project, shown after login at the first launch of
 * each month and after an update (cadence owned by the main process,
 * support-reminder.mjs). It can always be closed; it has no off switch.
 * Tone: honest and warm, one clear action, no guilt and no pressure.
 */
const FACTS = [
  { icon: WifiOff, key: 'support.appeal.factLocal' },
  { icon: ShieldCheck, key: 'support.appeal.factFree' },
  { icon: Wrench, key: 'support.appeal.factMaintenance' }
];

const SUGGESTED = DONATION_TIERS.findIndex(tier => tier.suggested);

const SupportAppealModal = ({ show, reason, onClose }) => {
  const { t, i18n } = useTranslation();
  const [thanked, setThanked] = useState(false);
  const [tierIndex, setTierIndex] = useState(SUGGESTED);
  const thanksHeading = useRef(null);
  const euro = useMemo(() => new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }), [i18n.language]);
  const tier = DONATION_TIERS[tierIndex];

  useEffect(() => { if (show) { setThanked(false); setTierIndex(SUGGESTED); } }, [show]);
  useEffect(() => { if (thanked) thanksHeading.current?.focus(); }, [thanked]);

  return (
    <Modal show={show} onHide={onClose} centered size="lg" dialogClassName="ag-appeal-dialog"
           contentClassName="ag-appeal" aria-labelledby="ag-appeal-title" data-testid="support-appeal">
      <div className="ag-appeal-grid">
        <aside className="ag-appeal-visual" aria-hidden="true">
          <img src={AppIcon} alt="" className="ag-appeal-mark" />
          <HeartHandshake className="ag-appeal-heart" size={56} strokeWidth={1.5} />
          <p className="ag-appeal-tagline">{t('support.appeal.tagline')}</p>
        </aside>

        <div className="ag-appeal-body">
          <button type="button" className="btn ag-appeal-close" onClick={onClose} aria-label={t('common.close')}>
            <X size={18} />
          </button>

          {thanked ? (
            <div className="ag-appeal-thanks" role="status">
              <h2 id="ag-appeal-title" ref={thanksHeading} tabIndex={-1}>{t('support.appeal.thanksTitle')}</h2>
              <p>{t('support.appeal.thanksBody')}</p>
              <div className="ag-appeal-actions">
                <button type="button" className="btn btn-primary" onClick={onClose}>{t('common.close')}</button>
              </div>
            </div>
          ) : (
            <>
              <h2 id="ag-appeal-title">{t('support.appeal.title')}</h2>
              {reason === 'update' && <p className="ag-appeal-updated">{t('support.appeal.updated')}</p>}
              <p className="ag-appeal-lead">{t('support.appeal.lead')}</p>
              <ul className="ag-appeal-facts">
                {FACTS.map(({ icon: Icon, key }) => (
                  <li key={key}><Icon size={18} aria-hidden="true" /><span>{t(key)}</span></li>
                ))}
              </ul>
              <p className="ag-appeal-ask">{t('support.appeal.ask')}</p>
              <fieldset className="ag-appeal-tiers">
                <legend className="visually-hidden">{t('support.appeal.amountLegend')}</legend>
                <div className="ag-appeal-tier-row">
                  {DONATION_TIERS.map((option, index) => (
                    <label key={option.effectKey} className={`ag-appeal-tier${index === tierIndex ? ' is-selected' : ''}`}>
                      <input type="radio" name="ag-appeal-amount" className="visually-hidden" checked={index === tierIndex}
                             onChange={() => setTierIndex(index)} data-testid={`support-tier-${option.amount ?? 'other'}`} />
                      <span className="ag-appeal-tier-amount">{option.amount ? euro.format(option.amount) : t('support.appeal.other')}</span>
                      {option.suggested && <span className="ag-appeal-tier-badge">{t('support.appeal.suggested')}</span>}
                    </label>
                  ))}
                </div>
                <p className="ag-appeal-effect" aria-live="polite">{t(tier.effectKey)}</p>
              </fieldset>
              <div className="ag-appeal-actions">
                <a className="btn btn-primary ag-appeal-donate" href={donationUrl(tier.amount)} target="_blank"
                   rel="noopener noreferrer" data-testid="support-appeal-donate" onClick={() => setThanked(true)}>
                  {tier.amount ? t('support.appeal.donateAmount', { amount: euro.format(tier.amount) }) : t('support.appeal.donate')}
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
                <button type="button" className="btn btn-link ag-appeal-later" onClick={onClose}>
                  {t('support.appeal.later')}
                </button>
              </div>
              <p className="ag-appeal-note">{t('support.appeal.note')}</p>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default SupportAppealModal;
