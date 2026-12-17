import { useOrchard } from '../state/OrchardContext.jsx';
import { Badge, Button, Empty } from '../components/UI.jsx';
import { photoUrl } from '../services/apiClient.js';

function SamplePhoto() {
  return <div className="upload-box has-photo"><svg className="sample-leaf" viewBox="0 0 260 190" role="img" aria-label="Демонстрационный лист с пятнами"><path d="M128 175C72 130 85 63 168 18c37 81 15 128-40 157Z" fill="#64874b" /><path d="m128 173 37-145M143 115l-27-27m39-15 20-20m-40 91-25-17" fill="none" stroke="#c9d3a4" strokeWidth="2.6" /><circle cx="136" cy="76" r="7" fill="#b19455" /><circle cx="159" cy="113" r="8" fill="#ae8a4d" /><circle cx="127" cy="123" r="5" fill="#b39253" /><path d="m128 173-6 14" stroke="#617444" strokeWidth="3" /></svg><span className="photo-caption">Пример фотографии</span></div>;
}
export default function RecordDialog({ modal }) {
  const C = useOrchard(), record = C.observations.find(item => item.id === modal.recordId), tree = record && C.findTree(record.treeId);
  if (!record || !tree) return <Empty title="Осмотр недоступен">Выберите запись текущего сада.</Empty>;
  return <><Badge status={record.status} />{record.photoKind === 'sample' && <div className="record-photo"><SamplePhoto /></div>}
    {record.photoKind === 'file' && <div className="record-photo"><img src={photoUrl(record.gardenId, record.treeId, record.id)} alt="Фотография осмотра" /></div>}
    {record.diagnosis && <><div className="record-section"><div className="eyebrow">Предполагаемый диагноз</div><h3>{record.diagnosis}</h3></div><div className="record-section"><div className="eyebrow">Рекомендации</div><p className="result-text">{record.recommendations}</p></div></>}
    {record.comment && <div className="record-section"><div className="eyebrow">Наблюдение</div><p className="result-text">{record.comment}</p></div>}
    {record.ai && <><p className="inline-note ai-note">{C.source === 'api' ? 'Ответ ИИ' : 'Демоответ ИИ'} · {record.edited ? 'внесены правки садовода' : 'проверено и сохранено садоводом'}</p><details className="ai-original"><summary>Исходный ответ ИИ</summary><p><strong>{record.ai.diagnosis}</strong></p><p>{record.ai.recommendations}</p></details></>}
    <div className="modal-actions"><Button kind="secondary" data-action="record-tree" onClick={() => C.openModal('tree', { treeId: tree.id })}>Паспорт дерева</Button></div>
  </>;
}
