import React from 'react';
import { Modal } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { askToLeave, useUnsavedForm } from '../utils/unsavedForms';

/**
 * A dialog with a form (DS-FRM-006): the X, Esc and a click outside ask first when something was written.
 * Cancel and saving close it at once, because they are already a choice.
 */
export default function FormModal({ onHide, ...props }) {
  const { t } = useTranslation();
  const { onInput, written } = useUnsavedForm(props.show);
  const close = async () => {
    if (!written() || await askToLeave(t)) onHide();
  };
  return <Modal {...props} onHide={close} onInput={onInput} />;
}
