import { useOrchard } from '../state/OrchardContext.jsx';
import { Button, CardHeader, Empty, Heading } from '../components/UI.jsx';
import qrcode from '../vendor/qrcode.js';

const cache = new Map();
function qrImage(tree) {
  if (!cache.has(tree.id)) { const qr = qrcode(0, 'M'); qr.addData('smartorchard://tree/' + tree.id, 'Byte'); qr.make(); cache.set(tree.id, qr.createDataURL(5, 16)); }
  return cache.get(tree.id);
}
export default function QrPage() {
  const C = useOrchard(), { ui, setUi } = C;
  const trees = ui.selection.map(C.findTree).filter(Boolean), copies = Number(ui.copies);
  const valid = Number.isInteger(copies) && copies >= 1 && copies <= 12 && copies * trees.length <= 24;
  const labels = valid ? trees.flatMap(tree => Array.from({ length: copies }, () => tree)) : [];
  function choose() { setUi(previous => ({ ...previous, filter: 'all', query: '', regPage: 0 })); C.navigate('registry'); }
  return <><Heading title="QR-этикетки" action={<Button icon="list-checks" kind="secondary" onClick={choose}>Выбрать деревья</Button>}>{C.garden.name} · стабильный идентификатор каждого дерева</Heading>
    <section className="card print-card"><CardHeader title="Предпросмотр этикеток" action={<span className="qr-controls"><label className="field">Копий каждой<input id="qr-copies" type="number" min="1" max="12" value={ui.copies} onChange={event => setUi(previous => ({ ...previous, copies: event.target.value }))} aria-label="Количество копий" /></label><Button icon="printer" data-action="print-labels" onClick={() => window.print()} disabled={!trees.length || !valid}>Печать листа</Button></span>}>QR не меняется при повторной печати или переименовании сада</CardHeader>
    {!valid && <div className="error qr-error no-print" role="alert">Укажите от 1 до 12 копий, всего не более 24 этикеток за один вывод.</div>}
    {!trees.length ? <Empty title="Выберите деревья для печати" icon="qr-code">Откройте реестр и отметьте нужные деревья, до 24 за один вывод.</Empty> : <div className="label-grid" id="label-preview">{labels.map((tree, i) => <div className="qr-label" key={`${tree.id}-${i}`}><strong>{C.garden.name}</strong><img src={qrImage(tree)} alt={`QR ${C.code(tree)}`} /><strong>{C.code(tree)}</strong><small>Ряд {tree.row} · место {tree.place}</small></div>)}</div>}
    </section><p className="hint no-print">Для PDF выберите «Сохранить как PDF» в окне печати браузера. Физический принтер выбирается в том же окне; Bluetooth-подключение выполняется в мобильном приложении.</p>
  </>;
}
