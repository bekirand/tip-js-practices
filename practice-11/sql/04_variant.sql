-- Вариант 3: задачи высокого приоритета; выполненные сначала, затем по id (16, 25, 4, 13, 34).
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE priority = 'high'
ORDER BY completed DESC, id ASC;
