import React from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import RequiredLegend from './RequiredLegend';
import ErrorSummary from './ErrorSummary';
import { useUnsavedForm } from '../utils/unsavedForms';

const PaymentMethodForm = ({ associationId, method, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: method || {
      name: '',
      type: 'OTHER',
      active: true,
      hasCommission: false,
      fixedCommission: 0,
      percentageCommission: 0
    }
  });

  const hasCommission = watch('hasCommission');

  const { onInput } = useUnsavedForm();

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        associationId: associationId,
        fixedCommission: parseFloat(data.fixedCommission || 0),
        percentageCommission: parseFloat(data.percentageCommission || 0)
      };

      if (method?.id) {
        await associago.paymentMethods.update(method.id, payload);
      } else {
        await associago.paymentMethods.create(payload);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving payment method:', error);
      notify.error(t('finance.errorSavingPaymentMethod') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} onInput={onInput} className="p-2">
      <RequiredLegend />
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="payment-method-form-name" className="form-label ag-required">{t('finance.methodName')}</label>
        <input id="payment-method-form-name" aria-required="true" aria-invalid={errors.name ? 'true' : undefined} aria-describedby={errors.name ? 'payment-method-form-name-error' : undefined}
          {...register('name', { required: t('common.nameIsRequired') })}
          className="form-control"
          placeholder={t('paymentMethodForm.namePlaceholder')}
        />
        {errors.name && <span id="payment-method-form-name-error" className="text-danger small">{errors.name.message}</span>}
      </div>

      <div className="mb-3">
        <label htmlFor="payment-method-form-type" className="form-label">{t('common.type')}</label>
        <select id="payment-method-form-type" {...register('type')} className="form-select">
          <option value="CASH">{t('common.cash')}</option>
          <option value="BANK_TRANSFER">{t('common.bankTransfer')}</option>
          <option value="ONLINE">{t('finance.onlinePayment')}</option>
          <option value="OTHER">{t('common.other')}</option>
        </select>
      </div>

      <div className="form-check mb-3">
        <input
          type="checkbox"
          className="form-check-input"
          id="isActive"
          {...register('active')}
        />
        <label className="form-check-label" htmlFor="isActive">{t('common.active')}</label>
      </div>

      <hr />

      <div className="form-check mb-3">
        <input
          type="checkbox"
          className="form-check-input"
          id="hasCommission"
          {...register('hasCommission')}
        />
        <label className="form-check-label fw-bold" htmlFor="hasCommission">{t('finance.applyCommission')}</label>
      </div>

      {hasCommission && (
        <div className="row g-3 mb-3 bg-light p-3 rounded border">
          <div className="col-md-6">
            <label htmlFor="payment-method-form-fixed-commission" className="form-label">{t('finance.fixedCommission')}</label>
            <input id="payment-method-form-fixed-commission"
              type="number"
              step="0.01"
              {...register('fixedCommission')}
              className="form-control"
            />
          </div>
          <div className="col-md-6">
            <label htmlFor="payment-method-form-percentage-commission" className="form-label">{t('finance.percentageCommission')}</label>
            <input id="payment-method-form-percentage-commission"
              type="number"
              step="0.01"
              {...register('percentageCommission')}
              className="form-control"
            />
          </div>
        </div>
      )}

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('finance.saveMethod')}
        </button>
      </div>
    </form>
  );
};

export default PaymentMethodForm;
