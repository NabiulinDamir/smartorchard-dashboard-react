// Единственная точка выхода дэшборда в HTTP. Контракт — openapi.yaml бэкенда SmartOrchardBackend.
// По умолчанию относительный путь /v1: запросы уходят на тот же хост и обрабатываются прокси Vite,
// поэтому CORS в браузере не нужен. Для сборки без прокси задайте VITE_API_URL.
// import.meta.env существует только в Vite, поэтому модуль можно импортировать и из Node-скриптов.
const ENV = import.meta.env ?? {};
const BASE = String(ENV.VITE_API_URL ?? '/v1').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// Бэкенд всегда отвечает телом { error: { code, message } } с русским сообщением (app/errors.py).
async function read(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'Сервер не вернул данные. Проверьте подключение и повторите попытку.');
  }
  if (!response.ok) {
    const error = body?.error;
    throw new ApiError(response.status, error?.code || 'REQUEST_FAILED', error?.message || 'Сервер ответил некорректно.');
  }
  return body;
}

async function send(method, path, body, signal) {
  const form = body instanceof FormData;
  const headers = form || body === undefined ? {} : { 'Content-Type': 'application/json' };
  let response;
  try {
    response = await fetch(BASE + path, { method, headers, signal, body: form ? body : body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Сервер SmartOrchard недоступен. Проверьте подключение и повторите попытку.');
  }
  return read(response);
}

export const api = {
  get: (path, signal) => send('GET', path, undefined, signal),
  post: (path, body) => send('POST', path, body),
  patch: (path, body) => send('PATCH', path, body),
  put: (path, body) => send('PUT', path, body),
  delete: path => send('DELETE', path),
};

export const photoUrl = (gardenId, treeId, observationId) =>
  `${BASE}/gardens/${gardenId}/trees/${treeId}/observations/${observationId}/photo`;