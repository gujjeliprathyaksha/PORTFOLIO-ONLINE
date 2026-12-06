function validate(schemas) {
  return function validateRequest(req, _res, next) {
    for (const [part, schema] of Object.entries(schemas)) {
      const { error, value } = schema.validate(req[part], {
        abortEarly: false,
        convert: true,
      });

      if (error) {
        return next(error);
      }

      if (part === 'query') {
        Object.defineProperty(req, 'query', {
          value,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      } else {
        req[part] = value;
      }
    }

    return next();
  };
}

module.exports = validate;
