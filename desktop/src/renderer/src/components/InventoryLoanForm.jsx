import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';

import DateField from './DateField';
import { localDay } from '../utils/localDate';
const InventoryLoanForm = ({ itemId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({ mode: 'onBlur', shouldFocusError: false });
  const [members, setMembers] = useState([]);

  useEffect(() => {
    associago.memberships.getByAssociation().then(setMembers).catch(() => notify.error(t('list.loadError')));
  }, []);

  const onSubmit = async (data) => {
    try {
      await associago.inventory.createLoan({
        itemId: itemId,
        userAssociationId: data.memberId,
        loanDate: `${data.loanDate}T00:00:00`,
        expectedReturnDate: data.expectedReturnDate ? `${data.expectedReturnDate}T00:00:00` : null,
        conditionOnLoan: data.conditionOnLoan || null,
        notes: data.notes,
        status: 'ACTIVE'
      });
      onSuccess();
    } catch (error) {
      console.error('Error creating loan:', error);
      notify.error(t('inventory.errorCreatingLoan') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="inventory-loan-form-member-id" className="form-label ag-required">{t('common.selectMember')}</label>
        <select id="inventory-loan-form-member-id" aria-required="true" aria-invalid={errors.memberId ? 'true' : undefined} aria-describedby={errors.memberId ? 'inventory-loan-form-member-id-error' : undefined}
          {...register('memberId', { required: t('common.memberIsRequired') })}
          className="form-select"
        >
          <option value="">{t('common.select')}</option>
          {members.map(m => (
            <option key={m.id} value={m.id}>
              {m.user?.firstName} {m.user?.lastName}
            </option>
          ))}
        </select>
        {errors.memberId && <span id="inventory-loan-form-member-id-error" className="text-danger small">{errors.memberId.message}</span>}
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="inventory-loan-form-loan-date" className="form-label ag-required">{t('inventory.loanDate')}</label>
          <DateField id="inventory-loan-form-loan-date" aria-required="true" {...fieldErrorProps(errors, 'loanDate', 'inventory-loan-form-loan-date')}
            {...register('loanDate', { required: t('inventory.loanDateIsRequired') })}
            className="form-control"
            defaultValue={localDay()}
          />
          <FieldError error={errors.loanDate} field="inventory-loan-form-loan-date" />
        </div>
        <div className="col-md-6">
          <label htmlFor="inventory-loan-form-expected-return-date" className="form-label">{t('inventory.expectedReturnDate')}</label>
          <DateField id="inventory-loan-form-expected-return-date"
            {...register('expectedReturnDate')}
            className="form-control"
          />
        </div>
      </div>

      <div className="mb-3">
        <label htmlFor="inventory-loan-form-condition-on-loan" className="form-label">{t('inventory.conditionOnLoan')}</label>
        <select id="inventory-loan-form-condition-on-loan" {...register('conditionOnLoan')} className="form-select">
          <option value="">{t('common.select')}</option>
          <option value="NEW">{t('inventory.new')}</option>
          <option value="GOOD">{t('inventory.good')}</option>
          <option value="FAIR">{t('inventory.fair')}</option>
          <option value="POOR">{t('inventory.poor')}</option>
          <option value="BROKEN">{t('inventory.broken')}</option>
        </select>
      </div>

      <div className="mb-3">
        <label htmlFor="inventory-loan-form-notes" className="form-label">{t('common.notes')}</label>
        <textarea id="inventory-loan-form-notes"
          {...register('notes')}
          rows="3"
          className="form-control"
        />
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('inventory.registerLoan')}
        </button>
      </div>
    </form>
  );
};

export default InventoryLoanForm;
