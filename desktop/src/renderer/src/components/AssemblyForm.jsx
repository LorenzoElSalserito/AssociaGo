import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';
import useFormValidation from '../utils/useFormValidation';

const AssemblyForm = ({ associationId, assemblyId, onSuccess, onCancel }) => {
    const { t } = useTranslation();
    const { errors, submitCount, validate, formProps } = useFormValidation({ title: t('assemblies.titleIsRequired'), date: t('common.dateIsRequired') });
    const { id: routeId } = useParams();
    const navigate = useNavigate();

    // Use prop id if available (modal mode), otherwise route id (page mode)
    const id = assemblyId || routeId;
    const isEditMode = !!id;

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        date: '',
        startTime: '',
        endTime: '',
        location: '',
        type: 'ORDINARY',
        status: 'DRAFT',
        president: '',
        secretary: '',
        firstCallQuorum: 50,
        secondCallQuorum: 33,
        notes: ''
    });

    useEffect(() => {
        if (isEditMode) {
            associago.assemblies.getById(id)
                .then(data => {
                    const date = data.date ? new Date(data.date) : null;
                    const formattedDate = date ? date.toISOString().slice(0, 16) : '';
                    setFormData({
                        title: data.title || '',
                        description: data.description || '',
                        date: formattedDate,
                        startTime: data.startTime || '',
                        endTime: data.endTime || '',
                        location: data.location || '',
                        type: data.type || 'ORDINARY',
                        status: data.status || 'DRAFT',
                        president: data.president || '',
                        secretary: data.secretary || '',
                        firstCallQuorum: data.firstCallQuorum ?? 50,
                        secondCallQuorum: data.secondCallQuorum ?? 33,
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
                firstCallQuorum: parseFloat(formData.firstCallQuorum) || 0,
                secondCallQuorum: parseFloat(formData.secondCallQuorum) || 0
            };

            if (isEditMode) {
                await associago.assemblies.update(id, payload);
            } else {
                await associago.assemblies.create({ ...payload, associationId });
            }

            if (onSuccess) onSuccess();
            else navigate('/assemblies');
        } catch (err) {
            console.error(err);
            notify.error(t('assemblies.errorSavingAssembly'));
        }
    };

    return (
        <form {...formProps} onSubmit={handleSubmit} className="p-2">
            <ErrorSummary errors={errors} submitCount={submitCount} />
            <div className="mb-3">
                <label htmlFor="assembly-form-title" className="form-label ag-required">{t('common.title')}</label>
                <input id="assembly-form-title"
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    {...fieldErrorProps(errors, 'title', 'assembly-form-title')}
                    className="form-control"
                />
                <FieldError error={errors.title} field="assembly-form-title" />
            </div>

            <div className="mb-3">
                <label htmlFor="assembly-form-description" className="form-label">{t('common.description')}</label>
                <textarea id="assembly-form-description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="3"
                    className="form-control"
                />
            </div>

            <div className="row g-3 mb-3">
                <div className="col-md-4">
                    <label htmlFor="assembly-form-date" className="form-label ag-required">{t('common.date')}</label>
                    <input id="assembly-form-date"
                        type="datetime-local"
                        name="date"
                        value={formData.date}
                        onChange={handleChange}
                        required
                        {...fieldErrorProps(errors, 'date', 'assembly-form-date')}
                        className="form-control"
                    />
                    <FieldError error={errors.date} field="assembly-form-date" />
                </div>
                <div className="col-md-4">
                    <label htmlFor="assembly-form-start-time" className="form-label">{t('common.startTime')}</label>
                    <input id="assembly-form-start-time"
                        type="time"
                        name="startTime"
                        value={formData.startTime}
                        onChange={handleChange}
                        className="form-control"
                    />
                </div>
                <div className="col-md-4">
                    <label htmlFor="assembly-form-end-time" className="form-label">{t('common.endTime')}</label>
                    <input id="assembly-form-end-time"
                        type="time"
                        name="endTime"
                        value={formData.endTime}
                        onChange={handleChange}
                        className="form-control"
                    />
                </div>
            </div>

            <div className="mb-3">
                <label htmlFor="assembly-form-location" className="form-label">{t('common.location')}</label>
                <input id="assembly-form-location"
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="form-control"
                />
            </div>

            <div className="row g-3 mb-3">
                <div className="col-md-6">
                    <label htmlFor="assembly-form-type" className="form-label">{t('common.type')}</label>
                    <select id="assembly-form-type"
                        name="type"
                        value={formData.type}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="ORDINARY">{t('assemblies.ordinary')}</option>
                        <option value="EXTRAORDINARY">{t('assemblies.extraordinary')}</option>
                    </select>
                </div>
                <div className="col-md-6">
                    <label htmlFor="assembly-form-status" className="form-label">{t('common.status')}</label>
                    <select id="assembly-form-status"
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="DRAFT">{t('common.draft')}</option>
                        <option value="CALLED">{t('common.called')}</option>
                        <option value="IN_PROGRESS">{t('common.inProgress')}</option>
                        <option value="CLOSED">{t('common.closed')}</option>
                        <option value="CANCELLED">{t('common.cancelled')}</option>
                    </select>
                </div>
            </div>

            <div className="row g-3 mb-3">
                <div className="col-md-6">
                    <label htmlFor="assembly-form-president" className="form-label">{t('common.president')}</label>
                    <input id="assembly-form-president"
                        type="text"
                        name="president"
                        value={formData.president}
                        onChange={handleChange}
                        className="form-control"
                        placeholder={t('assemblies.assemblyPresident')}
                    />
                </div>
                <div className="col-md-6">
                    <label htmlFor="assembly-form-secretary" className="form-label">{t('common.secretary')}</label>
                    <input id="assembly-form-secretary"
                        type="text"
                        name="secretary"
                        value={formData.secretary}
                        onChange={handleChange}
                        className="form-control"
                        placeholder={t('assemblies.assemblySecretary')}
                    />
                </div>
            </div>

            <div className="row g-3 mb-3">
                <div className="col-md-6">
                    <label htmlFor="assembly-form-first-call-quorum" className="form-label">{t('assemblies.firstCallQuorum')} (%)</label>
                    <input id="assembly-form-first-call-quorum"
                        type="number"
                        name="firstCallQuorum"
                        {...fieldErrorProps(errors, 'firstCallQuorum', 'assembly-form-first-call-quorum')}
                        value={formData.firstCallQuorum}
                        onChange={handleChange}
                        min="0"
                        max="100"
                        step="0.1"
                        className="form-control"
                    />
                    <FieldError error={errors.firstCallQuorum} field="assembly-form-first-call-quorum" />
                </div>
                <div className="col-md-6">
                    <label htmlFor="assembly-form-second-call-quorum" className="form-label">{t('assemblies.secondCallQuorum')} (%)</label>
                    <input id="assembly-form-second-call-quorum"
                        type="number"
                        name="secondCallQuorum"
                        {...fieldErrorProps(errors, 'secondCallQuorum', 'assembly-form-second-call-quorum')}
                        value={formData.secondCallQuorum}
                        onChange={handleChange}
                        min="0"
                        max="100"
                        step="0.1"
                        className="form-control"
                    />
                    <FieldError error={errors.secondCallQuorum} field="assembly-form-second-call-quorum" />
                </div>
            </div>

            <div className="mb-3">
                <label htmlFor="assembly-form-notes" className="form-label">{t('common.notes')}</label>
                <textarea id="assembly-form-notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="2"
                    className="form-control"
                />
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                    type="button"
                    onClick={onCancel || (() => navigate('/assemblies'))}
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

export default AssemblyForm;
