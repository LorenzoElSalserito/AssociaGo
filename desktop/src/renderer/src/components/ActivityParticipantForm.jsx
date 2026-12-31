import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import CouponField from './CouponField';
import { couponErrorMessage } from '../utils/couponErrors';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import { localDay } from '../utils/localDate';

const ActivityParticipantForm = ({ activityId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({ mode: 'onBlur', shouldFocusError: false });
  const [members, setMembers] = useState([]);
  const [couponCode, setCouponCode] = useState('');

  useEffect(() => {
    associago.memberships.getByAssociation().then(setMembers).catch(() => notify.error(t('list.loadError')));
  }, []);

  const onSubmit = async (data) => {
    try {
      await associago.activities.addParticipant(activityId, {
        user: { id: data.userId },
        registrationDate: localDay(),
        isActive: true,
        couponCode: couponCode.trim() || null
      });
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
        <label htmlFor="activity-participant-form-user-id" className="form-label ag-required">{t('common.selectMember')}</label>
        <select id="activity-participant-form-user-id" aria-required="true" aria-invalid={errors.userId ? 'true' : undefined} aria-describedby={errors.userId ? 'activity-participant-form-user-id-error' : undefined}
          {...register('userId', { required: t('common.memberIsRequired') })}
          className="form-select"
        >
          <option value="">{t('common.select')}</option>
          {members.map(m => (
            <option key={m.id} value={m.user.id}>
              {m.user.firstName} {m.user.lastName} ({m.user.taxCode})
            </option>
          ))}
        </select>
        {errors.userId && <span id="activity-participant-form-user-id-error" className="text-danger small">{errors.userId.message}</span>}
      </div>

      <CouponField target={{ activityId: Number(activityId) }} code={couponCode} onCodeChange={setCouponCode} />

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

export default ActivityParticipantForm;
