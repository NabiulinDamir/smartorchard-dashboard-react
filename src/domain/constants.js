export const DEMO_DATE = '2026-10-29';
export const DEMO_TIME = '2026-10-29T09:41';
export const MOBILE_URL = 'https://smartorchard-mobile-mockups.secretflea262144.chatgpt.site/';
export const statuses = { healthy: 'Здорово', warning: 'Есть отклонения', dead: 'Погибло', unknown: 'Не обследовано' };
export const plural = { healthy: 'Здоровые', warning: 'Есть отклонения', dead: 'Погибшие', unknown: 'Не обследовано' };
export const categories = ['Посадочный материал', 'Материалы', 'Оборудование', 'Вода и энергия', 'Услуги', 'Другое'];
export const pages = [
  ['overview', 'Обзор сада', 'layout-dashboard'], ['board', 'Доска сада', 'trees'],
  ['registry', 'Реестр деревьев', 'list-tree'], ['observations', 'Осмотры и ИИ', 'scan-eye'],
  ['analytics', 'Аналитика', 'chart-spline'], ['qr', 'QR-этикетки', 'qr-code'],
  ['gardens', 'Мои сады', 'map'], ['crops', 'Культуры', 'sprout'],
  ['irrigation', 'Автополив', 'droplets'], ['finance', 'Затраты и окупаемость', 'chart-no-axes-combined'],
];
export const pageNames = Object.fromEntries(pages.map(([id, name]) => [id, name]));
