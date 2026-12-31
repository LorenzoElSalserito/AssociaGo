import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

import DateField from './DateField';
import { localDay } from '../utils/localDate';
const VolunteerExpenseForm = ({ volunteerId, expense, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: expense || {
      expenseDate: localDay(),
      description: '',
      amount: 0,
      status: 'PENDING'
    }
  });

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        volunteerId: volunteerId,
        amount: parseFloat(data.amount)
      };

      if (expense?.id) {
        // Update logic if needed, currently API only supports status update via specific endpoint
        // Assuming create for now or simple update if implemented
        notify.error(t('volunteerExpense.updateUnsupported'));
      } else {
        await associago.volunteers.createExpense(payload);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving expense:', error);
      notify.error(t('volunteers.errorSavingExpense') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="volunteer-expense-form-expense-date" className="form-label ag-required">{t('common.date')}</label>
        <DateField id="volunteer-expense-form-expense-date" aria-required="true" {...fieldErrorProps(errors, 'expenseDate', 'volunteer-expense-form-expense-date')}
          {...register('expenseDate', { required: t('form.validation.expenseDate') })}
          className="form-control"
        />
        <FieldError error={errors.expenseDate} field="volunteer-expense-form-expense-date" />
      </div>

      <div className="mb-3">
        <label htmlFor="volunteer-expense-form-description" className="form-label ag-required">{t('common.description')}</label>
        <input id="volunteer-expense-form-description" aria-required="true" {...fieldErrorProps(errors, 'description', 'volunteer-expense-form-description')}
          {...register('description', { required: t('common.descriptionIsRequired') })}
          className="form-control"
          placeholder={t('e.g. Travel reimbursement')}
        />
        <FieldError error={errors.description} field="volunteer-expense-form-description" />
      </div>

      <div className="mb-3">
        <label htmlFor="volunteer-expense-form-amount" className="form-label ag-required">{t('common.amount')} (&euro;)</label>
        <input id="volunteer-expense-form-amount" aria-required="true" {...fieldErrorProps(errors, 'amount', 'volunteer-expense-form-amount')}
          type="number"
          step="0.01"
          {...register('amount', { required: t('common.amountIsRequired'), min: { value: 0, message: t('form.validation.amountNotNegative') } })}
          className="form-control"
        />
        <FieldError error={errors.amount} field="volunteer-expense-form-amount" />
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('volunteers.saveExpense')}
        </button>
      </div>
    </form>
  );
};

export default VolunteerExpenseForm;
