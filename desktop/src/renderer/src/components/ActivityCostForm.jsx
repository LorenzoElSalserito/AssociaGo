import React from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

import DateField from './DateField';
import { localDay } from '../utils/localDate';
const ActivityCostForm = ({ activityId, cost, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: cost || {
      description: '',
      amount: 0,
      category: 'EQUIPMENT',
      date: localDay(),
      recurring: false,
      frequency: 'MONTHLY',
      supplier: '',
      notes: ''
    }
  });

  const onSubmit = async (data) => {
    try {
      if (cost?.id) {
        await associago.activities.updateCost(cost.id, data);
      } else {
        await associago.activities.addCost(activityId, data);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving cost:', error);
      notify.error(t('activities.errorSavingCost') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="activity-cost-form-description" className="form-label ag-required">{t('common.description')}</label>
        <input id="activity-cost-form-description" aria-required="true" aria-invalid={errors.description ? 'true' : undefined} aria-describedby={errors.description ? 'activity-cost-form-description-error' : undefined}
          {...register('description', { required: t('common.descriptionIsRequired') })}
          className="form-control"
        />
        {errors.description && <span id="activity-cost-form-description-error" className="text-danger small">{errors.description.message}</span>}
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-cost-form-amount" className="form-label ag-required">{t('common.amount')} (€)</label>
          <input id="activity-cost-form-amount" aria-required="true" {...fieldErrorProps(errors, 'amount', 'activity-cost-form-amount')}
            type="number"
            step="0.01"
            {...register('amount', { required: t('common.amountIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.amount} field="activity-cost-form-amount" />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-cost-form-category" className="form-label">{t('common.category')}</label>
          <select id="activity-cost-form-category" {...register('category')} className="form-select">
            <option value="MATERIALS">{t('activities.materials')}</option>
            <option value="EQUIPMENT">{t('activities.equipment')}</option>
            <option value="STAFF">{t('activities.staff')}</option>
            <option value="RENT">{t('activities.rentVenue')}</option>
            <option value="MARKETING">{t('activities.marketing')}</option>
            <option value="OTHER">{t('common.other')}</option>
          </select>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-cost-form-date" className="form-label ag-required">{t('common.date')}</label>
          <DateField id="activity-cost-form-date" aria-required="true" {...fieldErrorProps(errors, 'date', 'activity-cost-form-date')}
            {...register('date', { required: t('common.dateIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.date} field="activity-cost-form-date" />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-cost-form-supplier" className="form-label">{t('activities.supplier')}</label>
          <input id="activity-cost-form-supplier"
            {...register('supplier')}
            className="form-control"
          />
        </div>
      </div>

      <div className="form-check mb-3">
        <input
          type="checkbox"
          {...register('recurring')}
          className="form-check-input"
          id="recurring"
        />
        <label className="form-check-label" htmlFor="recurring">
          {t('activities.recurringCost')}
        </label>
      </div>

      <div className="mb-3">
        <label htmlFor="activity-cost-form-notes" className="form-label">{t('common.notes')}</label>
        <textarea id="activity-cost-form-notes"
          {...register('notes')}
          rows="2"
          className="form-control"
        />
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('activities.saveCost')}
        </button>
      </div>
    </form>
  );
};

export default ActivityCostForm;
