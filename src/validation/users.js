const Joi = require('joi');

const listQuery = Joi.object({
    limit: Joi.number().integer().min(1),
    sort: Joi.string().valid('email', 'pseudo', 'createdAt', 'updatedAt'),
    order: Joi.string().valid('asc', 'desc'),
});

const updateByAdmin = Joi.object({
    email: Joi.string().email(),
    pseudo: Joi.string().min(2),
    role: Joi.string().valid('user', 'employee', 'admin'),
}).min(1);

const updateSelf = Joi.object({
    email: Joi.string().email(),
    pseudo: Joi.string().min(2),
    password: Joi.string().min(8),
}).min(1);

module.exports = { listQuery, updateByAdmin, updateSelf };