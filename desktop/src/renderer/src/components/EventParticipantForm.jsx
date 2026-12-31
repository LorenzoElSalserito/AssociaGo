import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-bootstrap';
import CouponField from './CouponField';
import { couponErrorMessage } from '../utils/couponErrors';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import { localDateTime } from '../utils/localDate';

const EventParticipantForm = ({ eventId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting, submitCount } } = useForm({ mode: 'onBlur', shouldFocusError: false });
  const [members, setMembers] = useState([]);
  const [couponCode, setCouponCode] = useState('');
  const type = watch('type', 'MEMBER');

  useEffect(() => {
    associago.memberships.getByAssociation().then(setMembers).catch(() => notify.error(t('list.loadError')));
  }, []);

  const onSubmit = async (data) => {
    try {
      const payload = {
        status: 'REGISTERED',
        paymentStatus: 'PENDING',
        registrationDate: localDateTime(),
        couponCode: couponCode.trim() || null
      };

      if (data.type === 'MEMBER') {
          payload.user = { id: data.userId };
      } else {
          payload.guestName = data.guestName;
          payload.guestEmail = data.guestEmail;
      }

      await associago.events.addParticipant(eventId, payload);
      onSuccess();
    } catch (error) {
      console.error('Error adding participant:', error);
      notify.error(t('common.errorAddingParticipant') + ': ' + (couponErrorMessage(error.message, t) || error.message));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <span id="event-participant-type-label" className="form-label d-block">{t('events.participantType')}</span>
        <div className="d-flex gap-3" role="radiogroup" aria-labelledby="event-participant-type-label">
            <Form.Check
                id="event-participant-type-member"
                type="radio"
                label={t('common.member')}
                value="MEMBER"
                {...register('type')}
                defaultChecked
            />
            <Form.Check
                id="event-participant-type-guest"
                type="radio"
                label={t('events.guestExternal')}
                value="GUEST"
                {...register('type')}
            />
        </div>
      </div>

      {type === 'MEMBER' ? (
          <div className="mb-3">
            <label htmlFor="event-participant-form-user-id" className="form-label ag-required">{t('common.selectMember')}</label>
            <select id="event-participant-form-user-id" aria-required="true" aria-invalid={errors.userId ? 'true' : undefined} aria-describedby={errors.userId ? 'event-participant-form-user-id-error' : undefined}
              {...register('userId', { required: type === 'MEMBER' && t('common.memberIsRequired') })}
              className="form-select"
            >
              <option value="">{t('common.select')}</option>
              {members.map(m => (
                <option key={m.id} value={m.user.id}>
                  {m.user.firstName} {m.user.lastName} ({m.user.taxCode})
                </option>
              ))}
            </select>
            {errors.userId && <span id="event-participant-form-user-id-error" className="text-danger small">{errors.userId.message}</span>}
          </div>
      ) : (
          <>
              <div className="mb-3">
                <label htmlFor="event-participant-form-guest-name" className="form-label ag-required">{t('events.guestName')}</label>
                <input id="event-participant-form-guest-name" aria-required="true" aria-invalid={errors.guestName ? 'true' : undefined} aria-describedby={errors.guestName ? 'event-participant-form-guest-name-error' : undefined}
                  {...register('guestName', { required: type === 'GUEST' && t('common.nameIsRequired') })}
                  className="form-control"
                />
                {errors.guestName && <span id="event-participant-form-guest-name-error" className="text-danger small">{errors.guestName.message}</span>}
              </div>
              <div className="mb-3">
                <label htmlFor="event-participant-form-guest-email" className="form-label">{t('events.guestEmail')}</label>
                <input id="event-participant-form-guest-email"
                  type="email"
                  {...register('guestEmail')}
                  className="form-control"
                />
              </div>
          </>
      )}

      <CouponField
        target={{ eventId: Number(eventId), member: type === 'MEMBER' }}
        code={couponCode}
        onCodeChange={setCouponCode}
      />

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('common.addParticipant')}
        </button>
      </div>
    </form>
  );
};

export default EventParticipantForm;
