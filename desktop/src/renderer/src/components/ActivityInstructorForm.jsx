import React from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

const ActivityInstructorForm = ({ activityId, instructor, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: instructor || {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      specialization: '',
      certifications: '',
      compensation: 0,
      compensationType: 'HOURLY',
      active: true
    }
  });

  const onSubmit = async (data) => {
    try {
      if (instructor?.id) {
        await associago.activities.updateInstructor(instructor.id, data);
      } else {
        await associago.activities.addInstructor(activityId, data);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving instructor:', error);
      notify.error(t('activities.errorSavingInstructor') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-first-name" className="form-label ag-required">{t('common.firstName')}</label>
          <input id="activity-instructor-form-first-name" aria-required="true" {...fieldErrorProps(errors, 'firstName', 'activity-instructor-form-first-name')}
            {...register('firstName', { required: t('common.firstNameIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.firstName} field="activity-instructor-form-first-name" />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-last-name" className="form-label ag-required">{t('common.lastName')}</label>
          <input id="activity-instructor-form-last-name" aria-required="true" {...fieldErrorProps(errors, 'lastName', 'activity-instructor-form-last-name')}
            {...register('lastName', { required: t('common.lastNameIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.lastName} field="activity-instructor-form-last-name" />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-email" className="form-label">{t('common.email')}</label>
          <input id="activity-instructor-form-email"
            type="email"
            {...register('email')}
            className="form-control"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-phone" className="form-label">{t('common.phone')}</label>
          <input id="activity-instructor-form-phone"
            type="tel"
            {...register('phone')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-specialization" className="form-label">{t('activities.specialization')}</label>
          <input id="activity-instructor-form-specialization"
            {...register('specialization')}
            className="form-control"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-certifications" className="form-label">{t('activities.certifications')}</label>
          <input id="activity-instructor-form-certifications"
            {...register('certifications')}
            className="form-control"
            placeholder={t('e.g. CONI, FIGC, etc.')}
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-compensation" className="form-label">{t('activities.compensation')} (&euro;)</label>
          <input id="activity-instructor-form-compensation"
            type="number"
            step="0.01"
            {...register('compensation')}
            className="form-control"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="activity-instructor-form-compensation-type" className="form-label">{t('activities.compensationType')}</label>
          <select id="activity-instructor-form-compensation-type" {...register('compensationType')} className="form-select">
            <option value="HOURLY">{t('activities.hourly')}</option>
            <option value="FIXED">{t('activities.fixedRate')}</option>
            <option value="PERCENTAGE">{t('common.percentage')}</option>
          </select>
        </div>
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('activities.saveInstructor')}
        </button>
      </div>
    </form>
  );
};

export default ActivityInstructorForm;
