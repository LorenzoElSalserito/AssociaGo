import React from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';

const AssemblyDocumentForm = ({ assemblyId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: {
      name: '',
      type: 'ATTACHMENT',
      description: '',
      isMandatory: false
    }
  });

  const onSubmit = async (data) => {
    try {
      await associago.assemblies.addDocument(assemblyId, {
        name: data.name,
        type: data.type,
        description: data.description,
        isMandatory: data.isMandatory,
        filePath: 'pending-upload'
      });
      onSuccess();
    } catch (error) {
      console.error('Error adding document:', error);
      notify.error(t('assemblies.errorAddingDocument') + ': ' + error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label htmlFor="assembly-document-form-name" className="form-label ag-required">{t('assemblies.documentName')}</label>
        <input id="assembly-document-form-name" aria-required="true" aria-invalid={errors.name ? 'true' : undefined} aria-describedby={errors.name ? 'assembly-document-form-name-error' : undefined}
          {...register('name', { required: t('common.nameIsRequired') })}
          className="form-control"
        />
        {errors.name && <span id="assembly-document-form-name-error" className="text-danger small">{errors.name.message}</span>}
      </div>

      <div className="mb-3">
        <label htmlFor="assembly-document-form-type" className="form-label">{t('common.documentType')}</label>
        <select id="assembly-document-form-type" {...register('type')} className="form-select">
          <option value="MINUTES">{t('assemblies.minutes')}</option>
          <option value="CALL">{t('assemblies.callNotice')}</option>
          <option value="ATTACHMENT">{t('assemblies.attachment')}</option>
          <option value="BUDGET">{t('assemblies.budget')}</option>
        </select>
      </div>

      <div className="mb-3">
        <label htmlFor="assembly-document-form-description" className="form-label">{t('common.description')}</label>
        <textarea id="assembly-document-form-description"
          {...register('description')}
          rows="2"
          className="form-control"
        />
      </div>

      <div className="form-check mb-3">
        <input
          type="checkbox"
          {...register('isMandatory')}
          className="form-check-input"
          id="isMandatory"
        />
        <label className="form-check-label" htmlFor="isMandatory">
          {t('assemblies.mandatoryDocument')}
        </label>
      </div>

      <div className="mb-3">
        <label htmlFor="assembly-document-form-field" className="form-label">{t('common.file')}</label>
        <input id="assembly-document-form-field"
          type="file"
          className="form-control"
          disabled
        />
        <div className="form-text text-muted">{t('assemblies.fileUploadComingSoon')}</div>
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" onClick={onCancel} className="btn btn-outline-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? t('common.saving') : t('assemblies.addDocument')}
        </button>
      </div>
    </form>
  );
};

export default AssemblyDocumentForm;
