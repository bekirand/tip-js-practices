export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

const UPDATE_FIELD_MAP = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];
const ALLOWED_UPDATE_FIELDS = new Set(UPDATE_FIELD_MAP.map(([field]) => field));

// Экранирование спецсимволов LIKE/ILIKE для буквального поиска подстроки.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters = {}) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null && filters.completed !== undefined) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }
  if (filters.priority !== null && filters.priority !== undefined) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }
  if (filters.categoryId !== null && filters.categoryId !== undefined) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }
  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  return {
    text: `SELECT${taskColumns} FROM public.tasks${whereClause} ORDER BY id`,
    values,
  };
}

export function buildUpdateTaskQuery(id, changes) {
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    throw new TypeError('Передайте объект полей для изменения.');
  }

  const keys = Object.keys(changes);
  if (keys.length === 0) {
    throw new TypeError('Не переданы поля для изменения.');
  }

  for (const key of keys) {
    if (!ALLOWED_UPDATE_FIELDS.has(key)) {
      throw new TypeError(`Неизвестное поле для изменения: ${key}`);
    }
  }

  const setClauses = [];
  const values = [];

  for (const [field, column] of UPDATE_FIELD_MAP) {
    if (Object.hasOwn(changes, field)) {
      values.push(changes[field]);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  values.push(id);
  return {
    text: `UPDATE public.tasks SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING${taskColumns}`,
    values,
  };
}
