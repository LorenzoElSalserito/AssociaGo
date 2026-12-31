import React from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { translateVoteError } from '../utils/assemblyVoting';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';

const AssemblyMotionForm = ({ assemblyId, motion, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: {
      title: motion?.title || '',
      description: motion?.description || '',
      votingType: motion?.votingType || 'SIMPLE',
      orderNumber: motion?.orderNumber ?? 1,
      planned: motion?.planned ?? true,
      notes: motion?.notes || ''
    }
  });

  const onSubmit = async (data) => {
    try {
      const payload = {
        title: data.title,
        description: data.description,
        votingType: data.votingType,
        orderNumber: parseInt(data.orderNumber) || 1,
        planned: data.planned,
        notes: data.notes
      };

      if (motion?.id) await associago.assemblies.updateMotion(motion.id, payload);
      else await associago.assemblies.addMotion(assemblyId, payload);
      onSuccess();
    } catch (error) {
      console.error('Error saving motion:', error);
      notify.error(t('assemblies.errorSavingMotion') + ': ' + translateVoteError(t, error.message));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label className="form-label ag-required" htmlFor="motion-title">{t('common.title')}</label>
        <input
          id="motion-title" aria-required="true"
          aria-invalid={errors.title ? 'true' : 'false'}
          {...register('title', { required: t('assemblies.titleIsRequired') })}
          className="form-control"
        />
        {errors.title && <span className="text-danger small">{errors.title.message}</span>}
      </div>

      <div className="mb-3">
        <label className="form-label" htmlFor="motion-description">{t('common.description')}</label>
        <textarea
          id="motion-description"
          {...register('description')}
          rows="3"
          className="form-control"
        />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label className="form-label" htmlFor="motion-votingType">{t('assemblies.votingType')}</label>
          <select id="motion-votingType" {...register('votingType')} className="form-select">
            <option value="SIMPLE">{t('assemblies.simpleMajority')}</option>
            <option value="QUALIFIED">{t('assemblies.qualifiedMajority')}</option>
            <option value="UNANIMITY">{t('assemblies.unanimity')}</option>
            <option value="CONSULTATIVE">{t('assemblies.consultative')}</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="motion-orderNumber">{t('assemblies.orderNumber')}</label>
          <input
            id="motion-orderNumber"
            min="1"
            type="number"
            {...register('orderNumber')}
            className="form-control"
          />
        </div>
      </div>

      <div className="form-check mb-3">
        <input
          type="checkbox"
          {...register('planned')}
          className="form-check-input"
          id="motion-planned"
        />
        <label className="form-check-label" htmlFor="motion-planned">
          {t('assemblies.plannedOnAgenda')}
        </label>
      </div>

      <div className="mb-3">
        <label className="form-label" htmlFor="motion-notes">{t('common.notes')}</label>
        <textarea
          id="motion-notes"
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
          {isSubmitting ? t('common.saving') : t('assemblies.saveMotion')}
        </button>
      </div>
    </form>
  );
};

export default AssemblyMotionForm;
