import { useEffect, useState } from 'react'
import { Alert, Badge, Button, Card, Form } from 'react-bootstrap'
import Table from './common/Table'
import { CalendarClock, FileText, MapPin, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { associago } from '../api'
import { translateLocationType, translateDocumentType, translateDeadlineCategory, translateDeadlineStatus } from '../utils/enumTranslations'
import { confirmAction, notify } from '../feedback';
import { formatDate } from '../utils/format.js';

import DateField from './DateField';
import StatusChip from './StatusChip';
import { useUnsavedChanges } from '../utils/unsavedForms';
const emptyLocation = {
  locationType: 'legal',
  name: '',
  address: '',
  city: '',
  province: '',
  postalCode: '',
  country: 'IT',
  phone: '',
  email: '',
  isPrimary: false,
  notes: ''
}

const emptyDocument = { documentType: 'statute', title: '' }

const emptyDeadline = {
  title: '',
  description: '',
  dueDate: '',
  category: 'legal',
  reminderDays: 30,
  recurring: false,
  recurringMonths: 12
}

const AssociationRegistryPanel = ({ associationId }) => {
  const { t, i18n } = useTranslation()
  const [locations, setLocations] = useState([])
  const [documents, setDocuments] = useState([])
  const [deadlines, setDeadlines] = useState([])
  const [locationForm, setLocationForm] = useState(emptyLocation)
  const [deadlineForm, setDeadlineForm] = useState(emptyDeadline)
  const [documentFile, setDocumentFile] = useState(null)
  const [documentMeta, setDocumentMeta] = useState(emptyDocument)
  useUnsavedChanges(locationForm !== emptyLocation || deadlineForm !== emptyDeadline || documentMeta !== emptyDocument || documentFile !== null)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    if (associationId) loadData()
  }, [associationId])

  // AUD-29: registry rows are removed only after an explicit confirmation naming them, and a failure is reported.
  const removeEntry = async (entity, name, remove) => {
    if (!(await confirmAction({ title: t(`confirm.${entity}.title`, { name }), message: t('confirm.cannotUndo'), confirmLabel: t(`confirm.${entity}.action`), danger: true }))) return;
    try {
      await remove();
      await loadData();
    } catch (error) {
      notify.error(error);
    }
  };

  const loadData = async () => {
    try {
      const [locationsData, documentsData, deadlinesData] = await Promise.all([
        associago.getLocations(associationId),
        associago.getDocuments(associationId),
        associago.getDeadlines(associationId)
      ])
      setLocations(locationsData || [])
      setDocuments(documentsData || [])
      setDeadlines(deadlinesData || [])
    } catch (error) {
      setMessage({ type: 'danger', text: error.message })
    }
  }

  // A failure is told, and what was typed stays in the form.
  const addEntry = async (add, clear) => {
    try {
      await add()
      clear()
      await loadData()
    } catch (error) {
      notify.error(error)
    }
  }

  const addLocation = () => addEntry(() => associago.createLocation(associationId, locationForm), () => setLocationForm(emptyLocation))

  const addDeadline = () => addEntry(() => associago.createDeadline(associationId, deadlineForm), () => setDeadlineForm(emptyDeadline))

  const uploadDocument = () => documentFile && addEntry(
    () => associago.uploadDocument(associationId, documentFile, documentMeta.documentType, documentMeta.title),
    () => { setDocumentFile(null); setDocumentMeta(emptyDocument) })

  return (
    <div className="d-flex flex-column gap-4">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <Card className="border-0 shadow-sm">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h6 mb-0"><MapPin size={18} className="me-2" />{t('registry.locations')}</h2>
            <Badge bg="secondary">{locations.length}</Badge>
          </div>
          <div className="ag-inline-fields mb-3">
            <Form.Group controlId="registry-location-type"><Form.Label className="small fw-semibold">{t('registryUi.locationType')}</Form.Label><Form.Select value={locationForm.locationType} onChange={(e) => setLocationForm({ ...locationForm, locationType: e.target.value })}><option value="legal">{t('enum.locationType.legal')}</option><option value="operational">{t('enum.locationType.operational')}</option><option value="project">{t('enum.locationType.project')}</option></Form.Select></Form.Group>
            <Form.Group controlId="registry-location-name"><Form.Label className="small fw-semibold">{t('common.name')}</Form.Label><Form.Control value={locationForm.name} onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })} /></Form.Group>
            <Form.Group controlId="registry-location-address"><Form.Label className="small fw-semibold">{t('common.address')}</Form.Label><Form.Control value={locationForm.address} onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })} /></Form.Group>
            <Form.Group controlId="registry-location-city"><Form.Label className="small fw-semibold">{t('common.city')}</Form.Label><Form.Control value={locationForm.city} onChange={(e) => setLocationForm({ ...locationForm, city: e.target.value })} /></Form.Group>
            <Form.Group controlId="registry-location-province"><Form.Label className="small fw-semibold">{t('settings.prov')}</Form.Label><Form.Control value={locationForm.province} onChange={(e) => setLocationForm({ ...locationForm, province: e.target.value })} /></Form.Group>
            <Button onClick={addLocation}><Plus size={16} className="me-2" />{t('common.add')}</Button>
          </div>
          <Table responsive hover size="sm" className="mb-0">
            <thead><tr><th>{t('common.type')}</th><th>{t('common.name')}</th><th>{t('common.address')}</th><th>{t('settings.contacts')}</th><th><span className="visually-hidden">{t('common.actions')}</span></th></tr></thead>
            <tbody>
              {locations.length === 0 && <tr><td colSpan={5} className="text-muted small">{t('registryUi.noLocations')}</td></tr>}
              {locations.map((location) => (
                <tr key={location.id}>
                  <td>{translateLocationType(location.locationType, t)}</td>
                  <td>{location.name || '-'}</td>
                  <td>{[location.address, location.city, location.province].filter(Boolean).join(', ') || '-'}</td>
                  <td>{location.email || location.phone || '-'}</td>
                  <td className="text-end"><Button aria-label={t('common.delete')} title={t('common.delete')} variant="link" className="ag-icon-btn text-danger p-0" onClick={() => removeEntry('registryLocation', location.name || translateLocationType(location.locationType, t), () => associago.deleteLocation(associationId, location.id))}><Trash2 aria-hidden="true" size={14} /></Button></td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h6 mb-0"><FileText size={18} className="me-2" />{t('common.documents')}</h2>
            <Badge bg="secondary">{documents.length}</Badge>
          </div>
          <div className="ag-inline-fields mb-3">
            <Form.Group controlId="registry-document-type"><Form.Label className="small fw-semibold">{t('common.documentType')}</Form.Label><Form.Select value={documentMeta.documentType} onChange={(e) => setDocumentMeta({ ...documentMeta, documentType: e.target.value })}><option value="statute">{t('enum.documentType.statute')}</option><option value="regulation">{t('enum.documentType.regulation')}</option><option value="attachment">{t('enum.documentType.attachment')}</option></Form.Select></Form.Group>
            <Form.Group controlId="registry-document-title"><Form.Label className="small fw-semibold">{t('common.title')}</Form.Label><Form.Control value={documentMeta.title} onChange={(e) => setDocumentMeta({ ...documentMeta, title: e.target.value })} /></Form.Group>
            <Form.Group controlId="registry-document-file"><Form.Label className="small fw-semibold">{t('registryUi.documentFile')}</Form.Label><Form.Control type="file" onChange={(e) => setDocumentFile(e.target.files?.[0] || null)} /></Form.Group>
            <Button onClick={uploadDocument}>{t('settings.upload')}</Button>
          </div>
          <Table responsive hover size="sm" className="mb-0">
            <thead><tr><th>{t('common.type')}</th><th>{t('common.title')}</th><th>{t('common.file')}</th><th><span className="visually-hidden">{t('common.actions')}</span></th></tr></thead>
            <tbody>
              {documents.length === 0 && <tr><td colSpan={4} className="text-muted small">{t('registryUi.noDocuments')}</td></tr>}
              {documents.map((document) => (
                <tr key={document.id}>
                  <td>{translateDocumentType(document.documentType, t)}</td>
                  <td>{document.title}</td>
                  <td className="text-break">{document.filePath}</td>
                  <td className="text-end"><Button aria-label={t('common.delete')} title={t('common.delete')} variant="link" className="ag-icon-btn text-danger p-0" onClick={() => removeEntry('registryDocument', document.title, () => associago.deleteDocument(associationId, document.id))}><Trash2 aria-hidden="true" size={14} /></Button></td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h6 mb-0"><CalendarClock size={18} className="me-2" />{t('registry.deadlines')}</h2>
            <Badge bg="secondary">{deadlines.length}</Badge>
          </div>
          <div className="ag-inline-fields mb-3">
            <Form.Group controlId="registry-deadline-title"><Form.Label className="small fw-semibold">{t('common.title')}</Form.Label><Form.Control value={deadlineForm.title} onChange={(e) => setDeadlineForm({ ...deadlineForm, title: e.target.value })} /></Form.Group>
            <Form.Group controlId="registry-deadline-due"><Form.Label className="small fw-semibold">{t('registryUi.dueDate')}</Form.Label><DateField compact value={deadlineForm.dueDate} onChange={(e) => setDeadlineForm({ ...deadlineForm, dueDate: e.target.value })} /></Form.Group>
            <Form.Group controlId="registry-deadline-category"><Form.Label className="small fw-semibold">{t('registryUi.deadlineCategory')}</Form.Label><Form.Select value={deadlineForm.category} onChange={(e) => setDeadlineForm({ ...deadlineForm, category: e.target.value })}><option value="fiscal">{t('enum.deadlineCategory.fiscal')}</option><option value="legal">{t('enum.deadlineCategory.legal')}</option><option value="governance">{t('enum.deadlineCategory.governance')}</option><option value="insurance">{t('enum.deadlineCategory.insurance')}</option><option value="other">{t('enum.deadlineCategory.other')}</option></Form.Select></Form.Group>
            <Form.Group controlId="registry-deadline-reminder"><Form.Label className="small fw-semibold">{t('registryUi.reminderDays')}</Form.Label><Form.Control type="number" min="0" value={deadlineForm.reminderDays} onChange={(e) => setDeadlineForm({ ...deadlineForm, reminderDays: parseInt(e.target.value || '0', 10) })} /></Form.Group>
            <Button onClick={addDeadline}><Plus size={16} className="me-2" />{t('common.add')}</Button>
          </div>
          <Table responsive hover size="sm" className="mb-0">
            <thead><tr><th>{t('common.title')}</th><th>{t('registry.dueDate')}</th><th>{t('common.category')}</th><th>{t('common.status')}</th><th><span className="visually-hidden">{t('common.actions')}</span></th></tr></thead>
            <tbody>
              {deadlines.length === 0 && <tr><td colSpan={5} className="text-muted small">{t('registryUi.noDeadlines')}</td></tr>}
              {deadlines.map((deadline) => (
                <tr key={deadline.id}>
                  <td>{deadline.title}</td>
                  <td className="ag-tabular">{formatDate(deadline.dueDate, i18n.language)}</td>
                  <td>{translateDeadlineCategory(deadline.category, t)}</td>
                  <td><StatusChip domain="deadline" value={deadline.status}>{translateDeadlineStatus(deadline.status, t)}</StatusChip></td>
                  <td className="text-end d-flex justify-content-end gap-2">
                    {deadline.status !== 'completed' && <Button size="sm" variant="outline-success" onClick={() => associago.completeDeadline(associationId, deadline.id).then(loadData)}>{t('registry.markComplete')}</Button>}
                    <Button aria-label={t('common.delete')} title={t('common.delete')} variant="link" className="ag-icon-btn text-danger p-0" onClick={() => removeEntry('registryDeadline', deadline.title, () => associago.deleteDeadline(associationId, deadline.id))}><Trash2 aria-hidden="true" size={14} /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </div>
  )
}

export default AssociationRegistryPanel
