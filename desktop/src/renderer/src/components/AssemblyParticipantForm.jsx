import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { translateVoteError } from '../utils/assemblyVoting';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import { localDateTime } from '../utils/localDate';

const AssemblyParticipantForm = ({ assemblyId, participant, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const editing = Boolean(participant?.id);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: {
      memberId: participant?.userAssociationId != null ? String(participant.userAssociationId) : '',
      type: participant?.participationType || 'PRESENT',
      proxyReceiverId: participant?.proxyReceiverId != null ? String(participant.proxyReceiverId) : '',
      role: participant?.role || 'MEMBER',
      notes: participant?.notes || ''
    }
  });
  const [members, setMembers] = useState([]);
  const participationType = watch('type');
  const memberId = watch('memberId');

  useEffect(() => {
    associago.memberships.getByAssociation().then(setMembers).catch(() => notify.error(t('list.loadError')));
  }, []);

  const onSubmit = async (data) => {
    const payload = {
      userAssociationId: data.memberId,
      participationType: data.type,
      proxyReceiverId: data.type === 'PROXY' ? data.proxyReceiverId : null,
      role: data.role,
      notes: data.notes || null
    };
    try {
      if (editing) await associago.assemblies.updateParticipant(participant.id, payload);
      else await associago.assemblies.addParticipant(assemblyId, { ...payload, checkInTime: localDateTime() });
      onSuccess();
    } catch (error) {
      console.error('Error saving participant:', error);
      notify.error(t('common.errorAddingParticipant') + ': ' + translateVoteError(t, error.message));
    }
  };

  const memberOptions = (excludeId) => members
    .filter(m => String(m.id) !== String(excludeId || ''))
    .map(m => (
      <option key={m.id} value={m.id}>
        {m.user?.firstName} {m.user?.lastName}
      </option>
    ));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="mb-3">
        <label className="form-label ag-required" htmlFor="participant-memberId">{t('common.selectMember')}</label>
        <select
          id="participant-memberId" aria-required="true"
          aria-invalid={errors.memberId ? 'true' : 'false'}
          {...register('memberId', { required: t('common.memberIsRequired') })}
          className="form-select"
        >
          <option value="">{t('common.select')}</option>
          {memberOptions()}
        </select>
        {errors.memberId && <span className="text-danger small">{errors.memberId.message}</span>}
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label className="form-label" htmlFor="participant-type">{t('assemblies.participationType')}</label>
          <select id="participant-type" {...register('type')} className="form-select">
            <option value="PRESENT">{t('assemblies.present')}</option>
            <option value="PROXY">{t('assemblies.proxy')}</option>
            <option value="ABSENT">{t('assemblies.absent')}</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="participant-role">{t('common.role')}</label>
          <select id="participant-role" {...register('role')} className="form-select">
            <option value="MEMBER">{t('common.member')}</option>
            <option value="PRESIDENT">{t('common.president')}</option>
            <option value="SECRETARY">{t('common.secretary')}</option>
            <option value="SCRUTINEER">{t('assemblies.scrutineer')}</option>
          </select>
        </div>
      </div>

      {participationType === 'PROXY' && (
        <div className="mb-3">
          <label className="form-label" htmlFor="participant-proxyReceiverId">{t('assemblies.proxyReceiver')}</label>
          <select id="participant-proxyReceiverId" {...register('proxyReceiverId')} className="form-select">
            <option value="">{t('common.select')}</option>
            {memberOptions(memberId)}
          </select>
        </div>
      )}

      <div className="mb-3">
        <label className="form-label" htmlFor="participant-notes">{t('common.notes')}</label>
        <textarea
          id="participant-notes"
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
          {isSubmitting ? t('common.saving') : (editing ? t('common.save') : t('assemblies.registerPresence'))}
        </button>
      </div>
    </form>
  );
};

export default AssemblyParticipantForm;
