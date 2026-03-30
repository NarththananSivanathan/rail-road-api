const Joi = require('joi');

const register = Joi.object({
    email: Joi.string().email().max(255).required(),
    pseudo: Joi.string().min(2).max(50).required(),
    password: Joi.string().min(8).max(128).required(),
});

const login = Joi.object({
    email: Joi.string().email().max(255).required(),
    password: Joi.string().min(8).max(128).required(),
});

module.exports = { register, login };