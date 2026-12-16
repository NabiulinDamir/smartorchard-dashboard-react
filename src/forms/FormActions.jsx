import { Button } from '../components/UI.jsx';
export default function FormActions({ onCancel, children, cancelLabel = 'Отмена' }) {
  return <div className="modal-actions"><Button kind="secondary" data-action="modal-close" onClick={onCancel}>{cancelLabel}</Button><button type="submit" className="btn">{children}</button></div>;
}
