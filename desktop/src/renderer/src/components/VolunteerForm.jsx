import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';
import useFormValidation from '../utils/useFormValidation';

const VolunteerForm = ({ associationId, volunteerId, onSuccess, onCancel }) => {
    const { t } = useTranslation();
    const { errors, submitCount, validate, formProps } = useFormValidation({ userId: t('common.memberIsRequired') });
    const { id: routeId } = useParams();
    const navigate = useNavigate();

    // Use prop id if available (modal mode), otherwise route id (page mode)
    const id = volunteerId || routeId;
    const isEditMode = !!id;

    const [members, setMembers] = useState([]);
    const [formData, setFormData] = useState({
        userId: '',
        skills: '',
        availability: '',
        status: 'ACTIVE',
        notes: ''
    });

    useEffect(() => {
        associago.members.getAll().then(setMembers).catch(console.error);
    }, []);

    useEffect(() => {
        if (isEditMode) {
            associago.volunteers.getById(id)
                .then(data => {
                    setFormData({
                        userId: data.userId ?? '',
                        skills: data.skills || '',
                        availability: data.availability || '',
                        status: data.status || 'ACTIVE',
                        notes: data.notes || ''
                    });
                })
                .catch(err => console.error(err));
        }
    }, [id, isEditMode]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate(e.currentTarget)) return;

        try {
            const payload = {
                ...formData,
                userId: formData.userId ? parseInt(formData.userId) : null
            };

            if (isEditMode) {
                await associago.volunteers.update(id, payload);
            } else {
                await associago.volunteers.create({ ...payload, associationId });
            }

            if (onSuccess) onSuccess();
            else navigate('/volunteers');
        } catch (err) {
            console.error(err);
            notify.error(t('volunteers.errorSavingVolunteer'));
        }
    };

    return (
        <form {...formProps} onSubmit={handleSubmit} className="p-2">
            <ErrorSummary errors={errors} submitCount={submitCount} />
            <div className="mb-3">
                <label htmlFor="volunteer-form-user-id" className="form-label ag-required">{t('common.member')}</label>
                <select id="volunteer-form-user-id"
                    name="userId"
                    value={formData.userId}
                    onChange={handleChange}
                    required
                    {...fieldErrorProps(errors, 'userId', 'volunteer-form-user-id')}
                    className="form-select"
                >
                    <option value="">{t('common.selectAMember')}</option>
                    {members.map(m => (
                        <option key={m.id} value={m.id}>
                            {m.firstName} {m.lastName}
                        </option>
                    ))}
                </select>
                <FieldError error={errors.userId} field="volunteer-form-user-id" />
            </div>

            <div className="mb-3">
                <label htmlFor="volunteer-form-skills" className="form-label">{t('volunteers.skills')}</label>
                <input id="volunteer-form-skills"
                    type="text"
                    name="skills"
                    value={formData.skills}
                    onChange={handleChange}
                    className="form-control"
                    placeholder={t('volunteers.skillsPlaceholder')}
                />
            </div>

            <div className="mb-3">
                <label htmlFor="volunteer-form-availability" className="form-label">{t('volunteers.availability')}</label>
                <input id="volunteer-form-availability"
                    type="text"
                    name="availability"
                    value={formData.availability}
                    onChange={handleChange}
                    className="form-control"
                    placeholder={t('volunteers.availabilityPlaceholder')}
                />
            </div>

            <div className="mb-3">
                <label htmlFor="volunteer-form-status" className="form-label">{t('common.status')}</label>
                <select id="volunteer-form-status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="form-select"
                >
                    <option value="ACTIVE">{t('common.active')}</option>
                    <option value="INACTIVE">{t('common.inactive')}</option>
                </select>
            </div>

            <div className="mb-3">
                <label htmlFor="volunteer-form-notes" className="form-label">{t('common.notes')}</label>
                <textarea id="volunteer-form-notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="3"
                    className="form-control"
                />
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                    type="button"
                    onClick={onCancel || (() => navigate('/volunteers'))}
                    className="btn btn-secondary"
                >
                    {t('common.cancel')}
                </button>
                <button
                    type="submit"
                    className="btn btn-primary"
                >
                    {isEditMode ? t('common.update') : t('common.create')}
                </button>
            </div>
        </form>
    );
};

export default VolunteerForm;
