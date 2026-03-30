const Joi = require('joi');

function formatError(error) {
    return {
        error: 'ValidationError',
        details: error.details?.map(d => ({
            path: d.path.join('.'),
            message: d.message
        })) ?? [{ message: error.message }]
    };
}

function validate(schema, options = {}) {
    const joiOpts = { abortEarly: false, stripUnknown: true, ...options };
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, joiOpts);
        if (error) return res.status(400).json(formatError(error));
        req.body = value;
        next();
    };
}

function validateQuery(schema, options = {}) {
    const joiOpts = { abortEarly: false, stripUnknown: true, ...options };
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query, joiOpts);
        if (error) return res.status(400).json(formatError(error));
        req.query = value;
        next();
    };
}

function validateParams(schema, options = {}) {
    const joiOpts = { abortEarly: false, stripUnknown: true, ...options };
    return (req, res, next) => {
        const { error, value } = schema.validate(req.params, joiOpts);
        if (error) return res.status(400).json(formatError(error));
        req.params = value;
        next();
    };
}

const validateBody = validate;

module.exports = { validate, validateQuery, validateParams, validateBody };