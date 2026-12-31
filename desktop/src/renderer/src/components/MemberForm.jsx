import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { Calculator, FileHeart, Upload } from 'lucide-react';
import { MEMBER_ROLES } from '../utils/memberRoles';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';

import DateField from './DateField';
import MemberConsents from './MemberConsents';
import { localDay } from '../utils/localDate';
const MemberForm = ({ associationId, associationType, memberId, onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const isASD = associationType === 'ASD';
  const today = localDay();
  const { register, handleSubmit, setValue, reset, getValues, watch, formState: { errors, isSubmitting, submitCount } } = useForm({
    mode: 'onBlur', // DS-FRM-002: validate on leaving the field and on submit
    shouldFocusError: false, // ErrorSummary takes the focus (DS-FRM-003)
    defaultValues: {
      registrationDate: today,
      roles: ['MEMBER'],
    },
  });
  const [calculatingCF, setCalculatingCF] = useState(false);
  const [membership, setMembership] = useState(null);
  const [loadError, setLoadError] = useState(null);
  // A person already on file with the same tax code (shared registry, ADR-015).
  const [knownPerson, setKnownPerson] = useState(null);
  useEffect(() => {
    if (!memberId) return;
    let active = true;
    associago.memberships.getById(memberId).then(value => {
      if (!active) return;
      setMembership(value);
      reset({ ...value.user, registrationDate: value.joinDate || today, cardNumber: value.membershipCardNumber || '', roles: (value.role || 'MEMBER').split(',') });
    }).catch(error => { if (active) setLoadError(error.message); });
    return () => { active = false; };
  }, [memberId, reset, today]);


  // Watch for payment checkbox to conditionally show payment fields
  const registerPayment = watch('registerPayment', false);

  const onSubmit = async (data) => {
    try {
      // Normalizza le tipologie selezionate in CSV. Se nessuna è spuntata
      // (caso impossibile via UI ma difensivo), usa MEMBER come default.
      const rolesArray = Array.isArray(data.roles) ? data.roles : (data.roles ? [data.roles] : []);
      const rolesCsv = rolesArray.length > 0 ? rolesArray.join(',') : 'MEMBER';

      // La data di registrazione vale come arrivo del pagamento e come
      // data di iscrizione (joinDate sulla membership).
      const registrationDate = data.registrationDate || today;

      let user;
      if (memberId) {
        if (!membership) throw new Error(t('memberForm.notLoaded'));
        user = await associago.users.update(membership.user.id, { ...membership.user, ...data });
        await associago.memberships.update(memberId, { ...membership, role: rolesCsv, membershipCardNumber: data.cardNumber, joinDate: registrationDate });
      } else {
      // Step 1: the person. The tax code is the only automatic identity: a person
      // already on file (also from another association) is enrolled as they are.
      const taxCode = (data.taxCode || '').trim().toUpperCase();
      const existing = taxCode ? await associago.users.lookup(taxCode) : null;
      if (existing) {
        const alreadyMember = await associago.members.getById(existing.id).catch(() => null);
        if (alreadyMember) throw new Error(t('memberForm.alreadyMember', { name: `${existing.firstName} ${existing.lastName}` }));
        user = existing;
      } else {
        user = await associago.users.create({
          firstName: data.firstName,
          lastName: data.lastName,
          taxCode,
          email: data.email,
          phone: data.phone,
          birthDate: data.birthDate,
          birthPlace: data.birthPlace,
          gender: data.gender,
          address: data.address,
          city: data.city,
          zipCode: data.zipCode
        });
      }

      // Step 2: Create Membership (UserAssociation)
      await associago.memberships.create({
        user: { id: user.id },
        association: { id: associationId },
        role: rolesCsv,
        status: 'ACTIVE',
        joinDate: registrationDate,
        membershipCardNumber: data.cardNumber
      });

      }

      // Step 3: Save Medical Certificate (if ASD and data provided)
      if (isASD && data.medicalCertIssueDate) {
        try {
          await associago.medicalCertificates.save({
            userId: user.id,
            associationId,
            certificateType: data.medicalCertType || 'NON_AGONISTIC',
            issueDate: data.medicalCertIssueDate,
            expiryDate: data.medicalCertExpiryDate,
            issuedBy: data.medicalCertIssuedBy,
            medicalFacility: data.medicalCertFacility,
            notes: data.medicalCertNotes
          });
        } catch (medError) {
          console.warn('Member saved but medical certificate save failed', medError);
          notify.error(t('memberForm.medicalCertFailed'));
        }
      }

      // Step 4: Register Payment (if selected)
      if (data.registerPayment && data.paymentAmount > 0) {
        try {
          await associago.finance.createTransaction({
            associationId: associationId,
            date: registrationDate,
            amount: data.paymentAmount,
            type: 'INCOME',
            description: t('memberForm.feeDescription', { name: `${data.firstName} ${data.lastName}` }),
            paymentMethod: data.paymentMethod,
            userId: user.id,
          });
        } catch (paymentError) {
          console.warn('Membership created but payment registration failed', paymentError);
          notify.error(t('memberForm.paymentFailed'));
        }
      }

      onSuccess();
    } catch (error) {
      console.error('Error creating member:', error);
      notify.error(t('memberForm.saveFailed', { error: error.message }));
    }
  };

  const handleCalculateCF = async () => {
    const { firstName, lastName, birthDate, gender, birthPlaceCode } = getValues();

    if (!firstName || !lastName || !birthDate || !gender || !birthPlaceCode) {
      notify.error(t('memberForm.taxCodeMissingData'));
      return;
    }

    setCalculatingCF(true);
    try {
      const result = await associago.members.calculateFiscalCode({
        firstName, lastName, birthDate, gender, birthPlaceCode
      });
      if (result && result.fiscalCode) {
        setValue('taxCode', result.fiscalCode);
      }
    } catch (error) {
      notify.error(t('memberForm.taxCodeFailed', { error: error.message }));
    } finally {
      setCalculatingCF(false);
    }
  };

  if (memberId && !membership) return <div role={loadError ? 'alert' : 'status'} className={loadError ? 'alert alert-danger' : 'p-4'}>{loadError || t('common.loading')}</div>;
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-2">
      <ErrorSummary errors={errors} submitCount={submitCount} />
      <div className="row g-3">
        <div className="col-md-6">
          <label htmlFor="member-form-first-name" className="form-label ag-required">{t('common.firstName')}</label>
          <input id="member-form-first-name" aria-required="true" aria-invalid={errors.firstName ? 'true' : undefined} aria-describedby={errors.firstName ? 'member-form-first-name-error' : undefined}
            {...register('firstName', { required: t('common.firstNameIsRequired') })}
            className="form-control"
          />
          {errors.firstName && <span id="member-form-first-name-error" className="text-danger small">{errors.firstName.message}</span>}
        </div>
        <div className="col-md-6">
          <label htmlFor="member-form-last-name" className="form-label ag-required">{t('common.lastName')}</label>
          <input id="member-form-last-name" aria-required="true" aria-invalid={errors.lastName ? 'true' : undefined} aria-describedby={errors.lastName ? 'member-form-last-name-error' : undefined}
            {...register('lastName', { required: t('common.lastNameIsRequired') })}
            className="form-control"
          />
          {errors.lastName && <span id="member-form-last-name-error" className="text-danger small">{errors.lastName.message}</span>}
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-md-4">
          <label htmlFor="member-form-birth-date" className="form-label ag-required">{t('memberForm.birthDate')}</label>
          <DateField id="member-form-birth-date" aria-required="true" aria-invalid={errors.birthDate ? 'true' : undefined} aria-describedby={errors.birthDate ? 'member-form-birth-date-error' : undefined} {...register('birthDate', { required: t('memberForm.birthDateRequired') })} className="form-control" />
          {errors.birthDate && <span id="member-form-birth-date-error" className="text-danger small">{errors.birthDate.message}</span>}
        </div>
        <div className="col-md-4">
          <label htmlFor="member-form-gender" className="form-label ag-required">{t('memberForm.gender')}</label>
          <select id="member-form-gender" aria-required="true" aria-invalid={errors.gender ? 'true' : undefined} aria-describedby={errors.gender ? 'member-form-gender-error' : undefined} {...register('gender', { required: t('memberForm.genderRequired') })} className="form-select">
            <option value="">{t('common.select')}</option>
            <option value="M">{t('memberForm.male')}</option>
            <option value="F">{t('memberForm.female')}</option>
          </select>
          {errors.gender && <span id="member-form-gender-error" className="text-danger small">{errors.gender.message}</span>}
        </div>
        <div className="col-md-4">
          <label htmlFor="member-form-birth-place-code" className="form-label">{t('memberForm.birthPlaceCode')}</label>
          <input id="member-form-birth-place-code" {...register('birthPlaceCode')} className="form-control" placeholder={t('memberForm.birthPlaceCodePlaceholder')} />
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="member-form-tax-code" className="form-label ag-required">{t('common.fiscalCode')}</label>
        <div className="input-group">
          <input id="member-form-tax-code" aria-required="true"
            {...register('taxCode', {
              required: t('common.fiscalCodeIsRequired'),
              onBlur: async (event) => {
                const code = event.target.value.trim().toUpperCase();
                if (memberId || code.length !== 16) { setKnownPerson(null); return; }
                setKnownPerson(await associago.users.lookup(code).catch(() => null));
              }
            })}
            className="form-control"
            aria-describedby="member-known-person"
          />
          <button
            type="button"
            className="btn btn-outline-secondary d-flex align-items-center gap-2"
            onClick={handleCalculateCF}
            disabled={calculatingCF}
          >
            <Calculator size={16} /> {calculatingCF ? '...' : t('memberForm.calculate')}
          </button>
        </div>
        {errors.taxCode && <span className="text-danger small">{errors.taxCode.message}</span>}
        {knownPerson && (
          <div id="member-known-person" className="alert alert-info small mt-2 mb-0" role="status" data-testid="member-known-person">
            {t('memberForm.knownPerson', { name: `${knownPerson.firstName} ${knownPerson.lastName}` })}
          </div>
        )}
      </div>

      <div className="row g-3 mt-1">
        <div className="col-md-6">
          <label htmlFor="member-form-email" className="form-label">{t('common.email')}</label>
          <input id="member-form-email" type="email" {...register('email')} className="form-control" />
        </div>
        <div className="col-md-6">
          <label htmlFor="member-form-phone" className="form-label">{t('common.phone')}</label>
          <input id="member-form-phone" type="tel" {...register('phone')} className="form-control" />
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-md-12">
          <label htmlFor="member-form-address" className="form-label">{t('common.address')}</label>
          <input id="member-form-address" type="text" {...register('address')} className="form-control" placeholder={t('memberForm.addressPlaceholder')} />
        </div>
        <div className="col-md-8">
          <label htmlFor="member-form-city" className="form-label">{t('common.city')}</label>
          <input id="member-form-city" type="text" {...register('city')} className="form-control" />
        </div>
        <div className="col-md-4">
          <label htmlFor="member-form-zip-code" className="form-label">{t('common.zipCode')}</label>
          <input id="member-form-zip-code" type="text" {...register('zipCode')} className="form-control" />
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-md-6">
            <label htmlFor="member-form-card-number" className="form-label">{t('memberForm.cardNumber')}</label>
            <input id="member-form-card-number" {...register('cardNumber')} className="form-control" />
        </div>
        <div className="col-md-6">
            <label htmlFor="member-form-registration-date" className="form-label ag-required">
              {t('memberForm.registrationDate')}
              <span className="text-muted small ms-1">{t('memberForm.registrationDateHint')}</span>
            </label>
            <DateField id="member-form-registration-date" aria-required="true" aria-invalid={errors.registrationDate ? 'true' : undefined} aria-describedby={errors.registrationDate ? 'member-form-registration-date-error' : undefined}
              {...register('registrationDate', { required: t('common.dateIsRequired') })}
              className="form-control"
              max={today}
            />
            {errors.registrationDate && <span id="member-form-registration-date-error" className="text-danger small">{errors.registrationDate.message}</span>}
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-12">
          <label className="form-label">
            {t('memberForm.roles.title')}
            <span className="text-muted small ms-1">{t('memberForm.roles.hint')}</span>
          </label>
          <div className="d-flex flex-wrap gap-3 p-2 border rounded">
            {MEMBER_ROLES.map((r) => (
              <div className="form-check" key={r.value}>
                <input
                  type="checkbox"
                  id={`role-${r.value}`}
                  value={r.value}
                  className="form-check-input"
                  {...register('roles')}
                />
                <label className="form-check-label" htmlFor={`role-${r.value}`}>
                  {t(r.labelKey)}
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {isASD && (
        <>
          <hr className="my-4" />
          <div className="card border-primary border-opacity-25 mb-3">
            <div className="card-header bg-primary bg-opacity-10 d-flex align-items-center gap-2">
              <FileHeart size={18} className="text-primary" />
              <span className="fw-bold">{t('members.sportsMedicalCertificate')}</span>
            </div>
            <div className="card-body">
              <p className="text-muted small mb-3">{t('members.medicalCertificateHint')}</p>
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="member-form-medical-cert-type" className="form-label">{t('members.certificateType')}</label>
                  <select id="member-form-medical-cert-type" {...register('medicalCertType')} className="form-select">
                    <option value="NON_AGONISTIC">{t('members.nonAgonistic')}</option>
                    <option value="AGONISTIC">{t('members.agonistic')}</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label htmlFor="member-form-medical-cert-status" className="form-label">{t('common.status')}</label>
                  <select id="member-form-medical-cert-status" {...register('medicalCertStatus')} className="form-select" disabled>
                    <option value="MISSING">{t('members.missing')}</option>
                    <option value="VALID">{t('members.valid')}</option>
                    <option value="EXPIRING_SOON">{t('members.expiringSoon')}</option>
                    <option value="EXPIRED">{t('members.expired')}</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label htmlFor="member-form-medical-cert-issue-date" className="form-label">{t('members.issueDate')}</label>
                  <DateField id="member-form-medical-cert-issue-date" {...register('medicalCertIssueDate')} className="form-control" />
                </div>
                <div className="col-md-6">
                  <label htmlFor="member-form-medical-cert-expiry-date" className="form-label">{t('members.expiryDate')}</label>
                  <DateField id="member-form-medical-cert-expiry-date" {...register('medicalCertExpiryDate')} className="form-control" />
                </div>
                <div className="col-md-6">
                  <label htmlFor="member-form-medical-cert-issued-by" className="form-label">{t('members.certifyingDoctor')}</label>
                  <input id="member-form-medical-cert-issued-by" {...register('medicalCertIssuedBy')} className="form-control" placeholder={t('members.titlePlaceholder')} />
                </div>
                <div className="col-md-6">
                  <label htmlFor="member-form-medical-cert-facility" className="form-label">{t('members.medicalFacility')}</label>
                  <input id="member-form-medical-cert-facility" {...register('medicalCertFacility')} className="form-control" placeholder={t('members.hospitalClinic')} />
                </div>
                <div className="col-12">
                  <label htmlFor="member-form-medical-cert-notes" className="form-label">{t('common.notes')}</label>
                  <textarea id="member-form-medical-cert-notes" {...register('medicalCertNotes')} className="form-control" rows={2} />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {membership?.user?.id && (
        <>
          <hr className="my-4" />
          <MemberConsents personId={membership.user.id} />
        </>
      )}

      <hr className="my-4" />

      <div className="form-check mb-3">
        <input
            className="form-check-input"
            type="checkbox"
            id="registerPayment"
            {...register('registerPayment')} disabled={!!memberId}
        />
        <label className="form-check-label fw-bold" htmlFor="registerPayment">
            {t('memberForm.registerPayment')}
        </label>
      </div>

      {registerPayment && (
        <div className="card bg-light border-0 p-3 mb-3">
            <div className="row g-3">
                <div className="col-md-6">
                    <label htmlFor="member-form-payment-amount" className="form-label ag-required">{t('memberForm.amountEur')}</label>
                    <input id="member-form-payment-amount"
                        type="number"
                        step="0.01"
                        aria-required="true"
                        aria-invalid={errors.paymentAmount ? 'true' : undefined}
                        aria-describedby={errors.paymentAmount ? 'member-form-payment-amount-error' : undefined}
                        {...register('paymentAmount', { required: registerPayment && t('memberForm.paymentAmountRequired') })}
                        className="form-control"
                        defaultValue="20.00"
                    />
                    {errors.paymentAmount && <span id="member-form-payment-amount-error" className="text-danger small">{errors.paymentAmount.message}</span>}
                </div>
                <div className="col-md-6">
                    <label htmlFor="member-form-payment-method" className="form-label ag-required">{t('common.paymentMethod')}</label>
                    <select id="member-form-payment-method" aria-required="true" aria-invalid={errors.paymentMethod ? 'true' : undefined} aria-describedby={errors.paymentMethod ? 'member-form-payment-method-error' : undefined} {...register('paymentMethod', { required: registerPayment && t('memberForm.paymentMethodRequired') })} className="form-select">
                        <option value="CASH">{t('common.cash')}</option>
                        <option value="BANK_TRANSFER">{t('common.bankTransfer')}</option>
                        <option value="POS">{t('memberForm.posCard')}</option>
                        <option value="PAYPAL">PayPal</option>
                    </select>
                    {errors.paymentMethod && <span id="member-form-payment-method-error" className="text-danger small">{errors.paymentMethod.message}</span>}
                </div>
            </div>
        </div>
      )}

      <div className="d-flex justify-content-end gap-2 mt-4">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-outline-secondary"
        >
          {t('common.cancel')}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary"
        >
          {isSubmitting ? t('common.saving') : t('memberForm.save')}
        </button>
      </div>
    </form>
  );
};

export default MemberForm;
