import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { notify } from '../feedback';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';
import useFormValidation from '../utils/useFormValidation';
import { Info } from 'lucide-react';

import DateField from './DateField';
const InventoryForm = ({ associationId, itemId, onSuccess, onCancel }) => {
    const { t } = useTranslation();
    const { errors, submitCount, validate, formProps } = useFormValidation({ name: t('common.nameIsRequired') });
    const { id: routeId } = useParams();
    const navigate = useNavigate();

    // Use prop id if available (modal mode), otherwise route id (page mode)
    const id = itemId || routeId;
    const isEditMode = !!id;

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        inventoryCode: '',
        category: '',
        quantity: 1,
        location: '',
        acquisitionMethod: 'PURCHASE',
        purchaseDate: '',
        purchasePrice: 0,
        currentValue: '',
        depreciationYears: '',
        condition: 'NEW',
        status: 'AVAILABLE',
        assignedTo: '',
        notes: ''
    });

    const [people, setPeople] = useState([]);
    useEffect(() => {
        associago.users.getAll()
            .then(list => setPeople([...(list || [])].sort((x, y) => `${x.lastName} ${x.firstName}`.localeCompare(`${y.lastName} ${y.firstName}`))))
            .catch(() => setPeople([]));
    }, []);

    useEffect(() => {
        if (isEditMode) {
            associago.inventory.getById(id)
                .then(data => {
                    setFormData({
                        name: data.name || '',
                        description: data.description || '',
                        inventoryCode: data.inventoryCode || '',
                        category: data.category || '',
                        quantity: data.quantity ?? 1,
                        location: data.location || '',
                        acquisitionMethod: data.acquisitionMethod || 'PURCHASE',
                        purchaseDate: data.purchaseDate || '',
                        purchasePrice: data.purchasePrice ?? 0,
                        currentValue: data.currentValue ?? '',
                        depreciationYears: data.depreciationYears ?? '',
                        condition: data.condition || 'NEW',
                        status: data.status || 'AVAILABLE',
                        assignedTo: data.assignedTo ?? '',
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
                quantity: parseInt(formData.quantity) || 1,
                purchasePrice: formData.acquisitionMethod === 'PURCHASE' ? parseFloat(formData.purchasePrice) || 0 : null,
                currentValue: formData.currentValue ? parseFloat(formData.currentValue) : null,
                depreciationYears: formData.depreciationYears ? parseInt(formData.depreciationYears) : null,
                assignedTo: formData.assignedTo ? parseInt(formData.assignedTo) : null
            };

            if (isEditMode) {
                await associago.inventory.update(id, payload);
            } else {
                await associago.inventory.create({ ...payload, associationId });
            }

            if (onSuccess) onSuccess();
            else navigate('/inventory');
        } catch (err) {
            console.error(err);
            notify.error(t('inventory.errorSavingItem'));
        }
    };

    return (
        <form {...formProps} onSubmit={handleSubmit} className="p-2">
            <ErrorSummary errors={errors} submitCount={submitCount} />
            <div className="row g-3 mb-3">
                <div className="col-md-8">
                    <label htmlFor="inventory-form-name" className="form-label ag-required">{t('inventory.itemName')}</label>
                    <input id="inventory-form-name"
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        {...fieldErrorProps(errors, 'name', 'inventory-form-name')}
                        className="form-control"
                    />
                    <FieldError error={errors.name} field="inventory-form-name" />
                </div>
                <div className="col-md-4">
                    <label htmlFor="inventory-form-inventory-code" className="form-label">{t('inventory.inventoryCode')}</label>
                    <input id="inventory-form-inventory-code"
                        type="text"
                        name="inventoryCode"
                        value={formData.inventoryCode}
                        onChange={handleChange}
                        className="form-control"
                        placeholder={t('e.g. INV-001')}
                    />
                </div>
            </div>

            <div className="mb-3">
                <label htmlFor="inventory-form-description" className="form-label">{t('common.description')}</label>
                <textarea id="inventory-form-description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="3"
                    className="form-control"
                />
            </div>

            <div className="row g-3 mb-3">
                <div className="col-md-4">
                    <label htmlFor="inventory-form-category" className="form-label">{t('common.category')}</label>
                    <input id="inventory-form-category"
                        type="text"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        className="form-control"
                    />
                </div>
                <div className="col-md-4">
                    <label htmlFor="inventory-form-quantity" className="form-label">{t('inventory.quantity')}</label>
                    <input id="inventory-form-quantity"
                        type="number"
                        name="quantity"
                        {...fieldErrorProps(errors, 'quantity', 'inventory-form-quantity')}
                        value={formData.quantity}
                        onChange={handleChange}
                        className="form-control"
                    />
                    <FieldError error={errors.quantity} field="inventory-form-quantity" />
                </div>
                <div className="col-md-4">
                    <label htmlFor="inventory-form-location" className="form-label">{t('common.location')}</label>
                    <input id="inventory-form-location"
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                        className="form-control"
                    />
                </div>
            </div>

            <div className="row g-3 mb-3">
                <div className="col-md-6">
                    <label htmlFor="inventory-form-acquisition-method" className="form-label">{t('inventory.acquisitionMethod')}</label>
                    <select id="inventory-form-acquisition-method"
                        name="acquisitionMethod"
                        value={formData.acquisitionMethod}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="PURCHASE">{t('inventory.purchase')}</option>
                        <option value="DONATION">{t('inventory.donation')}</option>
                        <option value="LOAN">{t('inventory.loan')}</option>
                        <option value="UNKNOWN">{t('common.unknown')}</option>
                    </select>
                </div>
                <div className="col-md-6">
                    <label className="form-label" htmlFor="inventory-assignedTo">{t('inventory.assignedTo')}</label>
                    {/* A person of this association (B-16: the link is a real key to the person registry). */}
                    <select
                        id="inventory-assignedTo"
                        name="assignedTo"
                        value={formData.assignedTo}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="">{t('common.none')}</option>
                        {people.map(person => (
                            <option key={person.id} value={person.id}>{[person.lastName, person.firstName].filter(Boolean).join(' ')}</option>
                        ))}
                    </select>
                </div>
            </div>

            {formData.acquisitionMethod === 'PURCHASE' && (
                <div className="row g-3 mb-3 bg-light p-3 rounded mx-0">
                    <div className="col-md-6">
                        <label htmlFor="inventory-form-purchase-price" className="form-label">{t('inventory.purchasePrice')} (&euro;)</label>
                        <input id="inventory-form-purchase-price"
                            type="number"
                            step="0.01"
                            name="purchasePrice"
                            {...fieldErrorProps(errors, 'purchasePrice', 'inventory-form-purchase-price')}
                            value={formData.purchasePrice}
                            onChange={handleChange}
                            className="form-control"
                        />
                        <FieldError error={errors.purchasePrice} field="inventory-form-purchase-price" />
                        {!isEditMode && (
                            <div className="form-text text-success">
                                <Info size={14} className="me-1" aria-hidden="true" />{t('inventoryForm.autoTransaction')}
                            </div>
                        )}
                    </div>
                    <div className="col-md-6">
                        <label htmlFor="inventory-form-purchase-date" className="form-label">{t('inventory.purchaseDate')}</label>
                        <DateField id="inventory-form-purchase-date"
                            name="purchaseDate"
                            value={formData.purchaseDate}
                            onChange={handleChange}
                            className="form-control"
                        />
                    </div>
                </div>
            )}

            <div className="row g-3 mb-3">
                <div className="col-md-4">
                    <label htmlFor="inventory-form-current-value" className="form-label">{t('inventory.currentValue')} (&euro;)</label>
                    <input id="inventory-form-current-value"
                        type="number"
                        step="0.01"
                        name="currentValue"
                        {...fieldErrorProps(errors, 'currentValue', 'inventory-form-current-value')}
                        value={formData.currentValue}
                        onChange={handleChange}
                        className="form-control"
                        placeholder={t('common.optional')}
                    />
                    <FieldError error={errors.currentValue} field="inventory-form-current-value" />
                </div>
                <div className="col-md-4">
                    <label htmlFor="inventory-form-depreciation-years" className="form-label">{t('inventory.depreciationYears')}</label>
                    <input id="inventory-form-depreciation-years"
                        type="number"
                        name="depreciationYears"
                        {...fieldErrorProps(errors, 'depreciationYears', 'inventory-form-depreciation-years')}
                        value={formData.depreciationYears}
                        onChange={handleChange}
                        className="form-control"
                        placeholder={t('common.optional')}
                    />
                    <FieldError error={errors.depreciationYears} field="inventory-form-depreciation-years" />
                </div>
                <div className="col-md-4">
                    <label htmlFor="inventory-form-condition" className="form-label">{t('inventory.condition')}</label>
                    <select id="inventory-form-condition"
                        name="condition"
                        value={formData.condition}
                        onChange={handleChange}
                        className="form-select"
                    >
                        <option value="NEW">{t('inventory.new')}</option>
                        <option value="GOOD">{t('inventory.good')}</option>
                        <option value="FAIR">{t('inventory.fair')}</option>
                        <option value="POOR">{t('inventory.poor')}</option>
                        <option value="BROKEN">{t('inventory.broken')}</option>
                    </select>
                </div>
            </div>

            <div className="mb-3">
                <label htmlFor="inventory-form-status" className="form-label">{t('common.status')}</label>
                <select id="inventory-form-status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="form-select"
                >
                    <option value="AVAILABLE">{t('inventory.available')}</option>
                    <option value="IN_USE">{t('inventory.inUse')}</option>
                    <option value="LOANED">{t('inventory.loaned')}</option>
                    <option value="LOST">{t('inventory.lost')}</option>
                    <option value="DISPOSED">{t('inventory.disposed')}</option>
                </select>
            </div>

            <div className="mb-3">
                <label htmlFor="inventory-form-notes" className="form-label">{t('common.notes')}</label>
                <textarea id="inventory-form-notes"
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
                    onClick={onCancel || (() => navigate('/inventory'))}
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

export default InventoryForm;
