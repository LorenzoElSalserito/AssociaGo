import React, { useId } from 'react';
import { Modal as BsModal } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import FormModal from './FormModal';

const Modal = ({ isOpen, onClose, title, children, size = "lg" }) => {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <FormModal show={isOpen} onHide={onClose} size={size} centered aria-labelledby={titleId}>
      <BsModal.Header closeButton closeLabel={t('feedback.close')}>
        <BsModal.Title id={titleId}>{title}</BsModal.Title>
      </BsModal.Header>
      <BsModal.Body>
        {/* Shown by CSS only when the form has required fields (B-37, AUD-17). */}
        <p className="ag-required-legend">{t('form.requiredLegend')}</p>
        {children}
      </BsModal.Body>
    </FormModal>
  );
};

export default Modal;
