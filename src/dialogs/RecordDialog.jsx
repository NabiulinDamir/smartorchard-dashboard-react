import { useOrchard } from '../state/OrchardContext.jsx';
import { Badge, Button, Empty } from '../components/UI.jsx';
import { photoUrl } from '../services/apiClient.js';

export default function RecordDialog({ modal }) {
  const C = useOrchard(), record = C.observations.find(item => item.id === modal.recordId), tree = record && C.findTree(record.treeId);
  if (!record || !tree) return <Empty title="Осмотр недоступен">Выберите запись текущего сада.</Empty>;
  return <><Badge status={record.status} />
    {record.photoPath && <div className="record-photo"><img src={photoUrl(record.gardenId, record.treeId, record.id)} alt="Фотография осмотра" /></div>}
    {record.diagnosis && <><div className="record-section"><div className="eyebrow">Предполагаемый диагноз</div><h3>{record.diagnosis}</h3></div><div className="record-section"><div className="eyebrow">Рекомендации</div><p className="result-text">{record.recommendations}</p></div></>}
    {record.comment && <div className="record-section"><div className="eyebrow">Наблюдение</div><p className="result-text">{record.comment}</p></div>}
    {record.ai && <details className="ai-original"><summary>Исходный ответ ИИ</summary><p><strong>{record.ai.diagnosis}</strong></p><p>{record.ai.recommendations}</p></details>}
    <div className="modal-actions"><Button kind="secondary" data-action="record-tree" onClick={() => C.openModal('tree', { treeId: tree.id })}>Паспорт дерева</Button></div>
  </>;
}
