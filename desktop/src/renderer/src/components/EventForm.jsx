import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

import DateField from './DateField';
const EventForm = ({ associationId, eventId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const isEditMode = !!eventId;
  const { register, handleSubmit, reset, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: {
      name: '',
      description: '',
      type: 'MEETING',
      startDate: '',
      startTime: '',
      endDate: '',
      endTime: '',
      location: '',
      address: '',
      maxParticipants: '',
      costMember: '',
      costNonMember: '',
      isPublic: false,
      status: 'PLANNED',
      requireRegistration: true,
      generateInvoice: false
    }
  });

  useEffect(() => {
    if (isEditMode) {
      associago.events.getById(eventId).then(data => {
        const start = data.startDatetime ? new Date(data.startDatetime) : null;
        const end = data.endDatetime ? new Date(data.endDatetime) : null;
        reset({
          name: data.name || '',
          description: data.description || '',
          type: data.type || 'MEETING',
          startDate: start ? start.toISOString().split('T')[0] : '',
          startTime: start ? start.toTimeString().slice(0, 5) : '',
          endDate: end ? end.toISOString().split('T')[0] : '',
          endTime: end ? end.toTimeString().slice(0, 5) : '',
          location: data.location || '',
          address: data.address || '',
          maxParticipants: data.maxParticipants ?? '',
          costMember: data.costMember ?? '',
          costNonMember: data.costNonMember ?? '',
          isPublic: data.public ?? data.isPublic ?? false,
          status: data.status || 'PLANNED',
          requireRegistration: data.requireRegistration ?? true,
          generateInvoice: data.generateInvoice ?? false
        });
      }).catch(err => console.error('Error loading event:', err));
    }
  }, [eventId, isEditMode, reset]);

  const onSubmit = async (data) => {
    try {
      const payload = {
        associationId: associationId,
        name: data.name,
        description: data.description,
        type: data.type,
        startDatetime: `${data.startDate}T${data.startTime || '00:00:00'}`,
        endDatetime: data.endDate ? `${data.endDate}T${data.endTime || '00:00:00'}` : null,
        location: data.location,
        address: data.address,
        maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants) : null,
        costMember: data.costMember ? parseFloat(data.costMember) : 0,
        costNonMember: data.costNonMember ? parseFloat(data.costNonMember) : 0,
        public: data.isPublic,
        status: data.status,
        requireRegistration: data.requireRegistration,
        generateInvoice: data.generateInvoice
      };

      if (isEditMode) {
        await associago.events.update(eventId, payload);
      } else {
        await associago.events.create(payload);
      }

      onSuccess();
    } catch (error) {
      console.error('Error saving event:', error);
      notify.error(t('events.errorSavingEvent') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="event-form-name" className="form-label ag-required">{t('events.eventName')}</label>
        <input id="event-form-name" aria-required="true" aria-invalid={errors.name ? 'true' : undefined} aria-describedby={errors.name ? 'event-form-name-error' : undefined}
          {...register('name', { required: t('common.nameIsRequired') })}
          className="form-control"
        />
        {errors.name && <span id="event-form-name-error" className="text-danger small">{errors.name.message}</span>}
      </div>

      <div className="mb-3">
        <label htmlFor="event-form-description" className="form-label">{t('common.description')}</label>
        <textarea id="event-form-description"
          {...register('description')}
          rows="3"
          className="form-control"
        />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="event-form-type" className="form-label ag-required">{t('common.type')}</label>
          <select id="event-form-type" aria-required="true" {...fieldErrorProps(errors, 'type', 'event-form-type')}
            {...register('type', { required: t('events.typeIsRequired') })}
            className="form-select"
          >
            <option value="MEETING">{t('events.meetingAssembly')}</option>
            <option value="PARTY">{t('events.party')}</option>
            <option value="FUNDRAISER">{t('events.fundraiser')}</option>
            <option value="CONGRESS">{t('events.congress')}</option>
            <option value="CONFERENCE">{t('events.conference')}</option>
            <option value="OTHER">{t('common.other')}</option>
          </select>
          <FieldError error={errors.type} field="event-form-type" />
        </div>
        <div className="col-md-6">
          <label htmlFor="event-form-status" className="form-label">{t('common.status')}</label>
          <select id="event-form-status"
            {...register('status')}
            className="form-select"
          >
            <option value="PLANNED">{t('common.planned')}</option>
            <option value="CONFIRMED">{t('common.confirmed')}</option>
            <option value="IN_PROGRESS">{t('common.inProgress')}</option>
            <option value="COMPLETED">{t('common.completed')}</option>
            <option value="CANCELLED">{t('common.cancelled')}</option>
          </select>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="event-form-start-date" className="form-label ag-required">{t('common.startDate')}</label>
          <DateField id="event-form-start-date" aria-required="true" {...fieldErrorProps(errors, 'startDate', 'event-form-start-date')}
            {...register('startDate', { required: t('common.startDateIsRequired') })}
            className="form-control"
          />
          <FieldError error={errors.startDate} field="event-form-start-date" />
        </div>
        <div className="col-md-6">
          <label htmlFor="event-form-start-time" className="form-label">{t('common.startTime')}</label>
          <input id="event-form-start-time"
            type="time"
            {...register('startTime')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="event-form-end-date" className="form-label">{t('common.endDate')}</label>
          <DateField id="event-form-end-date"
            {...register('endDate')}
            className="form-control"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="event-form-end-time" className="form-label">{t('common.endTime')}</label>
          <input id="event-form-end-time"
            type="time"
            {...register('endTime')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="event-form-location" className="form-label">{t('common.location')}</label>
          <input id="event-form-location"
            {...register('location')}
            className="form-control"
          />
        </div>
        <div className="col-md-6">
          <label htmlFor="event-form-address" className="form-label">{t('common.address')}</label>
          <input id="event-form-address"
            {...register('address')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <label htmlFor="event-form-max-participants" className="form-label">{t('common.maxParticipants')}</label>
          <input id="event-form-max-participants"
            type="number"
            {...register('maxParticipants')}
            className="form-control"
            placeholder={t('common.unlimited')}
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="event-form-cost-member" className="form-label">{t('events.memberCost')} (&euro;)</label>
          <input id="event-form-cost-member"
            type="number"
            step="0.01"
            {...register('costMember')}
            className="form-control"
          />
        </div>
        <div className="col-md-4">
          <label htmlFor="event-form-cost-non-member" className="form-label">{t('events.nonMemberCost')} (&euro;)</label>
          <input id="event-form-cost-non-member"
            type="number"
            step="0.01"
            {...register('costNonMember')}
            className="form-control"
          />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="form-check">
            <input
              type="checkbox"
              {...register('isPublic')}
              className="form-check-input"
              id="isPublic"
            />
            <label className="form-check-label" htmlFor="isPublic">
              {t('events.publicEvent')}
            </label>
          </div>
        </div>
        <div className="col-md-4">
          <div className="form-check">
            <input
              type="checkbox"
              {...register('requireRegistration')}
              className="form-check-input"
              id="requireRegistration"
            />
            <label className="form-check-label" htmlFor="requireRegistration">
              {t('common.requireRegistration')}
            </label>
          </div>
        </div>
        <div className="col-md-4">
          <div className="form-check">
            <input
              type="checkbox"
              {...register('generateInvoice')}
              className="form-check-input"
              id="generateInvoice"
            />
            <label className="form-check-label" htmlFor="generateInvoice">
              {t('common.generateInvoice')}
            </label>
          </div>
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
          {isSubmitting ? t('common.saving') : (isEditMode ? t('events.updateEvent') : t('events.saveEvent'))}
        </button>
      </div>
    </form>
  );
};

export default EventForm;
