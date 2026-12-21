import { useEffect, useState } from 'react'
import { Alert, Badge, Button, Card, Col, Form, Row, Table } from 'react-bootstrap'
import { CalendarClock, FileText, MapPin, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { associago } from '../api'
import { translateLocationType, translateDocumentType, translateDeadlineCategory, translateDeadlineStatus } from '../utils/enumTranslations'
import { confirmAction, notify } from '../feedback';

import DateField from './DateField';
import StatusChip from './StatusChip';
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
  const { t } = useTranslation()
  const [locations, setLocations] = useState([])
  const [documents, setDocuments] = useState([])
  const [deadlines, setDeadlines] = useState([])
  const [locationForm, setLocationForm] = useState(emptyLocation)
  const [deadlineForm, setDeadlineForm] = useState(emptyDeadline)
  const [documentFile, setDocumentFile] = useState(null)
  const [documentMeta, setDocumentMeta] = useState({ documentType: 'statute', title: '' })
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

  const addLocation = async () => {
    await associago.createLocation(associationId, locationForm)
    setLocationForm(emptyLocation)
    await loadData()
  }

  const addDeadline = async () => {
    await associago.createDeadline(associationId, deadlineForm)
    setDeadlineForm(emptyDeadline)
    await loadData()
  }

  const uploadDocument = async () => {
    if (!documentFile) return
    await associago.uploadDocument(associationId, documentFile, documentMeta.documentType, documentMeta.title)
    setDocumentFile(null)
    setDocumentMeta({ documentType: 'statute', title: '' })
    await loadData()
  }

  return (
    <div className="d-flex flex-column gap-4">
      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <Card className="border-0 shadow-sm">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="mb-0"><MapPin size={18} className="me-2" />{t('registry.locations')}</h6>
            <Badge bg="primary">{locations.length}</Badge>
          </div>
          <Row className="g-2 mb-3">
            <Col md={2}><Form.Select aria-label={t('registryUi.locationType')} value={locationForm.locationType} onChange={(e) => setLocationForm({ ...locationForm, locationType: e.target.value })}><option value="legal">{t('enum.locationType.legal')}</option><option value="operational">{t('enum.locationType.operational')}</option><option value="project">{t('enum.locationType.project')}</option></Form.Select></Col>
            <Col md={2}><Form.Control aria-label={t('common.name')} placeholder={t('common.name')} value={locationForm.name} onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })} /></Col>
            <Col md={3}><Form.Control aria-label={t('common.address')} placeholder={t('common.address')} value={locationForm.address} onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })} /></Col>
            <Col md={2}><Form.Control aria-label={t('common.city')} placeholder={t('common.city')} value={locationForm.city} onChange={(e) => setLocationForm({ ...locationForm, city: e.target.value })} /></Col>
            <Col md={1}><Form.Control aria-label={t('settings.prov')} placeholder={t('settings.prov')} value={locationForm.province} onChange={(e) => setLocationForm({ ...locationForm, province: e.target.value })} /></Col>
            <Col md={2}><Button className="w-100" onClick={addLocation}><Plus size={16} className="me-2" />{t('common.add')}</Button></Col>
          </Row>
          <Table responsive hover size="sm" className="mb-0">
            <thead><tr><th>{t('common.type')}</th><th>{t('common.name')}</th><th>{t('common.address')}</th><th>{t('settings.contacts')}</th><th></th></tr></thead>
            <tbody>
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
            <h6 className="mb-0"><FileText size={18} className="me-2" />{t('common.documents')}</h6>
            <Badge bg="secondary">{documents.length}</Badge>
          </div>
          <Row className="g-2 mb-3">
            <Col md={3}><Form.Select aria-label={t('common.documentType')} value={documentMeta.documentType} onChange={(e) => setDocumentMeta({ ...documentMeta, documentType: e.target.value })}><option value="statute">{t('enum.documentType.statute')}</option><option value="regulation">{t('enum.documentType.regulation')}</option><option value="attachment">{t('enum.documentType.attachment')}</option></Form.Select></Col>
            <Col md={3}><Form.Control aria-label={t('common.title')} placeholder={t('common.title')} value={documentMeta.title} onChange={(e) => setDocumentMeta({ ...documentMeta, title: e.target.value })} /></Col>
            <Col md={4}><Form.Control type="file" aria-label={t('registryUi.documentFile')} onChange={(e) => setDocumentFile(e.target.files?.[0] || null)} /></Col>
            <Col md={2}><Button className="w-100" onClick={uploadDocument}>{t('settings.upload')}</Button></Col>
          </Row>
          <Table responsive hover size="sm" className="mb-0">
            <thead><tr><th>{t('common.type')}</th><th>{t('common.title')}</th><th>{t('common.file')}</th><th></th></tr></thead>
            <tbody>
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
            <h6 className="mb-0"><CalendarClock size={18} className="me-2" />{t('registry.deadlines')}</h6>
            <Badge bg="warning" text="dark">{deadlines.length}</Badge>
          </div>
          <Row className="g-2 mb-3">
            <Col md={3}><Form.Control aria-label={t('common.title')} placeholder={t('common.title')} value={deadlineForm.title} onChange={(e) => setDeadlineForm({ ...deadlineForm, title: e.target.value })} /></Col>
            <Col md={3}><DateField compact aria-label={t('registryUi.dueDate')} value={deadlineForm.dueDate} onChange={(e) => setDeadlineForm({ ...deadlineForm, dueDate: e.target.value })} /></Col>
            <Col md={2}><Form.Select aria-label={t('registryUi.deadlineCategory')} value={deadlineForm.category} onChange={(e) => setDeadlineForm({ ...deadlineForm, category: e.target.value })}><option value="fiscal">{t('enum.deadlineCategory.fiscal')}</option><option value="legal">{t('enum.deadlineCategory.legal')}</option><option value="governance">{t('enum.deadlineCategory.governance')}</option><option value="insurance">{t('enum.deadlineCategory.insurance')}</option><option value="other">{t('enum.deadlineCategory.other')}</option></Form.Select></Col>
            <Col md={2}><Form.Control type="number" min="0" aria-label={t('registryUi.reminderDays')} value={deadlineForm.reminderDays} onChange={(e) => setDeadlineForm({ ...deadlineForm, reminderDays: parseInt(e.target.value || '0', 10) })} /></Col>
            <Col md={2}><Button className="w-100" onClick={addDeadline}><Plus size={16} className="me-2" />{t('common.add')}</Button></Col>
          </Row>
          <Table responsive hover size="sm" className="mb-0">
            <thead><tr><th>{t('common.title')}</th><th>{t('registry.dueDate')}</th><th>{t('common.category')}</th><th>{t('common.status')}</th><th></th></tr></thead>
            <tbody>
              {deadlines.map((deadline) => (
                <tr key={deadline.id}>
                  <td>{deadline.title}</td>
                  <td>{deadline.dueDate}</td>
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
