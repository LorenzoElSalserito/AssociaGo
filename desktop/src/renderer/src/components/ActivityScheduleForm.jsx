import React from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

const ActivityScheduleForm = ({ activityId, schedule, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: schedule || {
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '10:00',
      location: '',
      active: true
    }
  });

  const onSubmit = async (data) => {
    try {
      if (schedule?.id) {
        await associago.activities.updateSchedule(schedule.id, data);
      } else {
        await associago.activities.addSchedule(activityId, data);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving schedule:', error);
      notify.error(t('activities.errorSavingSchedule') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="activity-schedule-form-day-of-week" className="form-label">{t('activities.dayOfWeek')}</label>
        <select id="activity-schedule-form-day-of-week" {...register('dayOfWeek')} className="form-select">
          <option value="1">{t('activities.monday')}</option>
          <option value="2">{t('activities.tuesday')}</option>
          <option value="3">{t('activities.wednesday')}</option>
          <option value="4">{t('activities.thursday')}</option>
          <option value="5">{t('activities.friday')}</option>
          <option value="6">{t('activities.saturday')}</option>
          <option value="7">{t('activities.sunday')}</option>
        </select>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-schedule-form-start-time" className="form-label ag-required">{t('common.startTime')}</label>
          <input id="activity-schedule-form-start-time" aria-required="true" {...fieldErrorProps(errors, 'startTime', 'activity-schedule-form-start-time')}
            type="time"
            {...register('startTime', { required: t('common.startTimeIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.startTime} field="activity-schedule-form-start-time" />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-schedule-form-end-time" className="form-label ag-required">{t('common.endTime')}</label>
          <input id="activity-schedule-form-end-time" aria-required="true" {...fieldErrorProps(errors, 'endTime', 'activity-schedule-form-end-time')}
            type="time"
            {...register('endTime', { required: t('common.endTimeIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.endTime} field="activity-schedule-form-end-time" />
        </div>
      </div>

      <div className="mb-3">
        <label htmlFor="activity-schedule-form-location" className="form-label">{t('common.location')}</label>
        <input id="activity-schedule-form-location"
          {...register('location')}
          className="form-control"
          placeholder={t('common.optional')}
        />
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('activities.saveSchedule')}
        </button>
      </div>
    </form>
  );
};

export default ActivityScheduleForm;
