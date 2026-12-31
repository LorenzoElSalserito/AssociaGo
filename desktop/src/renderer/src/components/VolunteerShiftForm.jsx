import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

const VolunteerShiftForm = ({ volunteerId, shift, associationId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: shift || {
      startTime: '',
      endTime: '',
      role: '',
      hoursWorked: 0,
      status: 'SCHEDULED',
      hourlyValue: 0,
      description: '',
      eventId: '',
      activityId: ''
    }
  });

  const [events, setEvents] = useState([]);
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    associago.events.getAll().then(setEvents).catch(() => notify.error(t('list.loadError')));
    if (associationId) {
      associago.activities.getAll(associationId).then(setActivities).catch(() => notify.error(t('list.loadError')));
    }
  }, [associationId]);

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        volunteerId: volunteerId,
        eventId: data.eventId ? parseInt(data.eventId) : null,
        activityId: data.activityId ? parseInt(data.activityId) : null,
        hoursWorked: data.hoursWorked ? parseFloat(data.hoursWorked) : null,
        hourlyValue: data.hourlyValue ? parseFloat(data.hourlyValue) : null
      };

      if (shift?.id) {
        await associago.volunteers.updateShift(shift.id, payload);
      } else {
        await associago.volunteers.createShift(payload);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving shift:', error);
      notify.error(t('volunteers.errorSavingShift') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="volunteer-shift-form-start-time" className="form-label ag-required">{t('common.startTime')}</label>
          <input id="volunteer-shift-form-start-time" aria-required="true" {...fieldErrorProps(errors, 'startTime', 'volunteer-shift-form-start-time')}
            type="datetime-local"
            {...register('startTime', { required: t('common.startTimeIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.startTime} field="volunteer-shift-form-start-time" />
        </div>
        <div className="col-md-6">
          <label htmlFor="volunteer-shift-form-end-time" className="form-label ag-required">{t('common.endTime')}</label>
          <input id="volunteer-shift-form-end-time" aria-required="true" {...fieldErrorProps(errors, 'endTime', 'volunteer-shift-form-end-time')}
            type="datetime-local"
            {...register('endTime', { required: t('common.endTimeIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.endTime} field="volunteer-shift-form-end-time" />
        </div>
      </div>

      <div className="mb-3">
        <label htmlFor="volunteer-shift-form-role" className="form-label">{t('common.role')}</label>
        <input id="volunteer-shift-form-role"
          {...register('role')}
          className="form-control"
        />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="volunteer-shift-form-event-id" className="form-label">{t('volunteers.eventOptional')}</label>
          <select id="volunteer-shift-form-event-id" {...register('eventId')} className="form-select">
            <option value="">{t('common.none')}</option>
            {events.map(e => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </div>
        <div className="col-md-6">
          <label htmlFor="volunteer-shift-form-activity-id" className="form-label">{t('volunteers.activityOptional')}</label>
          <select id="volunteer-shift-form-activity-id" {...register('activityId')} className="form-select">
            <option value="">{t('common.none')}</option>
            {activities.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <label htmlFor="volunteer-shift-form-hours-worked" className="form-label">{t('volunteers.hoursWorked')}</label>
          <input id="volunteer-shift-form-hours-worked"
            type="number"
            step="0.5"
            {...register('hoursWorked')}
            className="form-control"
          />
        </div>
        <div className="col-md-4">
            <label htmlFor="volunteer-shift-form-hourly-value" className="form-label">{t('volunteers.hourlyValue')} (&euro;)</label>
            <input id="volunteer-shift-form-hourly-value"
                type="number"
                step="0.01"
                {...register('hourlyValue')}
                className="form-control"
            />
        </div>
        <div className="col-md-4">
          <label htmlFor="volunteer-shift-form-status" className="form-label">{t('common.status')}</label>
          <select id="volunteer-shift-form-status" {...register('status')} className="form-select">
            <option value="SCHEDULED">{t('volunteers.scheduled')}</option>
            <option value="COMPLETED">{t('common.completed')}</option>
            <option value="MISSED">{t('volunteers.missed')}</option>
          </select>
        </div>
      </div>

      <div className="mb-3">
          <label htmlFor="volunteer-shift-form-description" className="form-label">{t('volunteers.descriptionNotes')}</label>
          <textarea id="volunteer-shift-form-description"
              {...register('description')}
              rows="3"
              className="form-control"
          />
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('volunteers.saveShift')}
        </button>
      </div>
    </form>
  );
};

export default VolunteerShiftForm;
