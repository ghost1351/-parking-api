// Проверяет req.body по zod-схеме, заменяет его очищенными данными (лишние поля, например role, отбрасываются).
export const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body ?? {});
    next();
  } catch (err) {
    next(err);
  }
};
