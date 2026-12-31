import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import RequiredLegend from './RequiredLegend';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

import DateField from './DateField';
import { localDay } from '../utils/localDate';
import { useUnsavedForm } from '../utils/unsavedForms';
const CouponForm = ({ associationId, coupon, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: coupon || {
      code: '',
      description: '',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      startDate: localDay(),
      endDate: '',
      maxUses: 0,
      minAmount: 0,
      isActive: true
    }
  });

  const [activities, setActivities] = useState([]);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    associago.activities.getAll(associationId)
      .then(setActivities)
      .catch(() => notify.error(t('list.loadError')));
    associago.events.getAll()
      .then(setEvents)
      .catch(() => notify.error(t('list.loadError')));
  }, [associationId]);

  const { onInput } = useUnsavedForm();

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        associationId: associationId,
        discountValue: parseFloat(data.discountValue),
        minAmount: parseFloat(data.minAmount),
        maxUses: parseInt(data.maxUses),
        applicableActivities: data.applicableActivities
          ? data.applicableActivities.map(id => ({ id: parseInt(id) }))
          : [],
        applicableEvents: data.applicableEvents
          ? data.applicableEvents.map(id => ({ id: parseInt(id) }))
          : []
      };

      if (coupon?.id) {
        await associago.coupons.update(coupon.id, payload);
      } else {
        await associago.coupons.create(payload);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving coupon:', error);
      notify.error(t('coupons.errorSavingCoupon') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} onInput={onInput} className="p-2">
      <RequiredLegend />
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="coupon-form-code" className="form-label ag-required">{t('coupons.couponCode')}</label>
        <input id="coupon-form-code" aria-required="true" {...fieldErrorProps(errors, 'code', 'coupon-form-code')} {...register('code', { required: t('form.validation.couponCode') })} className="form-control" />
        <FieldError error={errors.code} field="coupon-form-code" />
      </div>

      <div className="mb-3">
        <label htmlFor="coupon-form-description" className="form-label">{t('common.description')}</label>
        <input id="coupon-form-description" {...register('description')} className="form-control" />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="coupon-form-discount-type" className="form-label">{t('coupons.discountType')}</label>
          <select id="coupon-form-discount-type" {...register('discountType')} className="form-select">
            <option value="PERCENTAGE">{t('common.percentage')}</option>
            <option value="FIXED_AMOUNT">{t('coupons.fixedAmount')}</option>
          </select>
        </div>
        <div className="col-md-6">
          <label htmlFor="coupon-form-discount-value" className="form-label ag-required">{t('coupons.discountValue')}</label>
          <input id="coupon-form-discount-value" aria-required="true" {...fieldErrorProps(errors, 'discountValue', 'coupon-form-discount-value')} type="number" step="0.01" {...register('discountValue', { required: t('form.validation.discountValue') })} className="form-control" />
          <FieldError error={errors.discountValue} field="coupon-form-discount-value" />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="coupon-form-start-date" className="form-label">{t('common.startDate')}</label>
          <DateField id="coupon-form-start-date" {...register('startDate')} className="form-control" />
        </div>
        <div className="col-md-6">
          <label htmlFor="coupon-form-end-date" className="form-label">{t('common.endDate')}</label>
          <DateField id="coupon-form-end-date" {...register('endDate')} className="form-control" />
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="coupon-form-max-uses" className="form-label">{t('coupons.maxUsesLabel')}</label>
          <input id="coupon-form-max-uses" type="number" {...register('maxUses')} className="form-control" />
        </div>
        <div className="col-md-6">
          <label htmlFor="coupon-form-min-amount" className="form-label">{t('coupons.minimumAmount')}</label>
          <input id="coupon-form-min-amount" type="number" step="0.01" {...register('minAmount')} className="form-control" />
        </div>
      </div>

      <div className="mb-3">
        <label htmlFor="coupon-form-applicable-activities" className="form-label">{t('coupons.applicableActivitiesLeaveEmptyForAll')}</label>
        <select id="coupon-form-applicable-activities" multiple {...register('applicableActivities')} className="form-select" style={{ height: '150px' }}>
          {activities.map(act => (
            <option key={act.id} value={act.id}>{act.name}</option>
          ))}
        </select>
      </div>

      <div className="mb-3">
        <label htmlFor="coupon-form-applicable-events" className="form-label">{t('coupons.applicableEventsLeaveEmptyForAll')}</label>
        <select id="coupon-form-applicable-events" multiple {...register('applicableEvents')} className="form-select" style={{ height: '150px' }}>
          {events.map(evt => (
            <option key={evt.id} value={evt.id}>{evt.name}</option>
          ))}
        </select>
        <div className="form-text">{t('couponApply.scopeHint')}</div>
      </div>

      <div className="form-check mb-3">
        <input type="checkbox" {...register('isActive')} className="form-check-input" id="coupon-active" />
        <label className="form-check-label" htmlFor="coupon-active">{t('common.active')}</label>
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">{t('common.cancel')}</button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('coupons.saveCoupon')}
        </button>
      </div>
    </form>
  );
};

export default CouponForm;
