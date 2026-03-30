const Joi = require("joi");

// POST /stations
const create = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  open_hour: Joi.string().pattern(/^\d{2}:\d{2}$/).required(),  // HH:mm
  close_hour: Joi.string().pattern(/^\d{2}:\d{2}$/).required(), // HH:mm
  image: Joi.string().uri().max(500).optional().allow(null),
});

// PATCH /stations/:id (tout optionnel)
const update = Joi.object({
  name: Joi.string().min(2).max(120),
  open_hour: Joi.string().pattern(/^\d{2}:\d{2}$/),
  close_hour: Joi.string().pattern(/^\d{2}:\d{2}$/),
  image: Joi.string().uri().max(500).allow(null),
}).min(1);

// GET /stations?sort=&order=&limit=
const listQuery = Joi.object({
  sort: Joi.string().valid("name").default("name"),
  order: Joi.string().valid("asc","desc").default("asc"),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = { create, update, listQuery };
