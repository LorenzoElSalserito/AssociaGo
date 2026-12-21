import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

import DateField from './DateField';
const ActivityForm = ({ associationId, activityId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting, submitCount } } = useForm({ mode: 'onBlur', shouldFocusError: false });

  const [loaded, setLoaded] = useState(!activityId);
  const [loadError, setLoadError] = useState(null);
  useEffect(() => {
    if (!activityId) return;
    let active = true;
    associago.activities.getById(activityId).then(data => { if (active) { reset(data); setLoaded(true); } })
      .catch(error => { if (active) setLoadError(error.message); });
    return () => { active = false; };
  }, [activityId, reset]);
  const onSubmit = async (data) => {
    try {
      const payload = {
          associationId: associationId,
          name: data.name,
          description: data.description,
          category: data.category,
          startDate: data.startDate,
          endDate: data.endDate || null,
          startTime: data.startTime || null,
          endTime: data.endTime || null,
          location: data.location,
          maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants) : null,
          cost: data.cost ? parseFloat(data.cost) : 0,
          isActive: data.isActive ?? true,
          // New fields
          subscriptionType: data.subscriptionType,
          scheduleDetails: data.scheduleDetails,
          requireRegistration: data.requireRegistration,
          generateInvoice: data.generateInvoice,
          imagePath: data.imagePath,
          documentPath: data.documentPath
      };
      // apiRequest adds the API token, language and association headers (ADR-014).
      if (activityId) await associago.activities.update(activityId, payload);
      else await associago.activities.create(payload);

      onSuccess();
    } catch (error) {
      console.error('Error creating activity:', error);
      notify.error(t('activityForm.saveFailed', { error: error.message }));
    }
  };

  if (!loaded) return <div role={loadError ? 'alert' : 'status'}>{loadError || t('common.loading')}</div>;
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="activity-form-name" className="form-label ag-required">{t('activities.activityName')}</label>
        <input id="activity-form-name" aria-required="true" aria-invalid={errors.name ? 'true' : undefined} aria-describedby={errors.name ? 'activity-form-name-error' : undefined}
          {...register('name', { required: t('common.nameIsRequired') })}
          className="form-control"
        />
        {errors.name && <span id="activity-form-name-error" className="text-danger small">{errors.name.message}</span>}
      </div>

      <div className="mb-3">
        <label htmlFor="activity-form-description" className="form-label">{t('common.description')}</label>
        <textarea id="activity-form-description"
          {...register('description')}
          rows="3"
          className="form-control"
        />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-form-category" className="form-label ag-required">{t('common.category')}</label>
          <select id="activity-form-category" aria-required="true" {...fieldErrorProps(errors, 'category', 'activity-form-category')}
            {...register('category', { required: t('activities.categoryIsRequired') })}
            className="form-select"
          >
            <option value="COURSE">{t('activities.course')}</option>
            <option value="WORKSHOP">{t('activities.workshop')}</option>
            <option value="SEMINAR">{t('activities.seminar')}</option>
            <option value="OTHER">{t('common.other')}</option>
          </select>
          <FieldError error={errors.category} field="activity-form-category" />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-form-subscription-type" className="form-label">{t('activities.subscriptionType')}</label>
          <select id="activity-form-subscription-type" {...register('subscriptionType')} className="form-select" defaultValue="ONE_TIME">
            <option value="ONE_TIME">{t('activities.oneTime')}</option>
            <option value="MONTHLY">{t('common.monthly')}</option>
            <option value="ANNUAL">{t('common.annual')}</option>
          </select>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-form-cost" className="form-label">{t('activities.cost')} (€)</label>
          <input id="activity-form-cost"
            type="number"
            step="0.01"
            {...register('cost')}
            className="form-control"
          />
        </div>
        <div className="col-md-6">
            <label htmlFor="activity-form-schedule-details" className="form-label">{t('activities.scheduleDetails')}</label>
            <input id="activity-form-schedule-details"
                type="text"
                {...register('scheduleDetails')}
                className="form-control"
                placeholder={t('activities.schedulePlaceholder')}
            />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-form-start-date" className="form-label ag-required">{t('common.startDate')}</label>
          <DateField id="activity-form-start-date" aria-required="true" {...fieldErrorProps(errors, 'startDate', 'activity-form-start-date')}
            {...register('startDate', { required: t('common.startDateIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.startDate} field="activity-form-start-date" />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-form-end-date" className="form-label">{t('common.endDate')}</label>
          <DateField id="activity-form-end-date"
            {...register('endDate')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-form-start-time" className="form-label">{t('common.startTime')}</label>
          <input id="activity-form-start-time"
            type="time"
            {...register('startTime')}
            className="form-control"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-form-end-time" className="form-label">{t('common.endTime')}</label>
          <input id="activity-form-end-time"
            type="time"
            {...register('endTime')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-8">
          <label htmlFor="activity-form-location" className="form-label">{t('common.location')}</label>
          <input id="activity-form-location"
            {...register('location')}
            className="form-control"
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="activity-form-max-participants" className="form-label">{t('common.maxParticipants')}</label>
          <input id="activity-form-max-participants"
            type="number"
            {...register('maxParticipants')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
          <div className="col-md-6">
              <label htmlFor="activity-form-image-path" className="form-label">{t('activities.imagePathUrl')}</label>
              <input id="activity-form-image-path" {...register('imagePath')} className="form-control" />
          </div>
          <div className="col-md-6">
              <label htmlFor="activity-form-document-path" className="form-label">{t('activities.documentPathUrl')}</label>
              <input id="activity-form-document-path" {...register('documentPath')} className="form-control" />
          </div>
      </div>

      <div className="mb-3">
          <div className="form-check form-check-inline">
              <input className="form-check-input" type="checkbox" id="requireRegistration" {...register('requireRegistration')} defaultChecked={true} />
              <label className="form-check-label" htmlFor="requireRegistration">{t('common.requireRegistration')}</label>
          </div>
          <div className="form-check form-check-inline">
              <input className="form-check-input" type="checkbox" id="generateInvoice" {...register('generateInvoice')} />
              <label className="form-check-label" htmlFor="generateInvoice">{t('common.generateInvoice')}</label>
          </div>
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-secondary"
        >
          {t('common.cancel')}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary"
        >
          {isSubmitting ? t('common.saving') : t('activities.saveActivity')}
        </button>
      </div>
    </form>
  );
};

export default ActivityForm;
