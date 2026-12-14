import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const result = validateTaskInput(source, { categoryIds: categories });
  assert.deepEqual(result, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  assert.deepEqual(
    validateTaskInput({ completed: false }, { partial: true, categoryIds: categories }),
    { completed: false },
  );
});

test('validateTaskInput отклоняет не-объект, массив и null', () => {
  for (const badBody of [null, [], 'строка', 42, true]) {
    assert.throws(
      () => validateTaskInput(badBody, { categoryIds: categories }),
      (error) =>
        error instanceof ApiError && error.status === 400 && error.code === 'VALIDATION_ERROR',
      String(badBody),
    );
  }
});

test('validateTaskInput сообщает обязательные и неизвестные поля POST', () => {
  assert.throws(
    () => validateTaskInput({ extra: 1, id: 10 }, { categoryIds: categories }),
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.code === 'VALIDATION_ERROR' &&
      Object.hasOwn(error.details, 'title') &&
      Object.hasOwn(error.details, 'priority') &&
      Object.hasOwn(error.details, 'categoryId') &&
      Object.hasOwn(error.details, 'extra') &&
      Object.hasOwn(error.details, 'id'),
  );
});

test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  assert.throws(
    () => validateTaskInput({}, { partial: true, categoryIds: categories }),
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.code === 'VALIDATION_ERROR' &&
      Object.hasOwn(error.details, 'body'),
  );
  assert.throws(
    () => validateTaskInput({ categoryId: 999 }, { partial: true, categoryIds: categories }),
    (error) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.code === 'VALIDATION_ERROR' &&
      Object.hasOwn(error.details, 'categoryId'),
  );
});

test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  assert.equal(
    validateTaskInput(
      { title: 'я'.repeat(100), priority: 'low', categoryId: 1 },
      { categoryIds: categories },
    ).title.length,
    100,
  );
  for (const badTitle of ['', '   ', 'я'.repeat(101), 123]) {
    assert.throws(
      () =>
        validateTaskInput(
          { title: badTitle, priority: 'low', categoryId: 1 },
          { categoryIds: categories },
        ),
      (error) =>
        error instanceof ApiError &&
        error.code === 'VALIDATION_ERROR' &&
        Object.hasOwn(error.details, 'title'),
      String(badTitle),
    );
  }
  assert.throws(
    () =>
      validateTaskInput(
        { title: 'Ок', priority: 'urgent', categoryId: 1 },
        { categoryIds: categories },
      ),
    (error) => error instanceof ApiError && Object.hasOwn(error.details, 'priority'),
  );
  assert.throws(
    () => validateTaskInput({ completed: 'false' }, { partial: true, categoryIds: categories }),
    (error) => error instanceof ApiError && Object.hasOwn(error.details, 'completed'),
  );
});
