const Joi = require("joi");

const create = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  time_of_departure: Joi.date().iso().required(),
  startStationId: Joi.number().integer().positive().required(),
  endStationId: Joi.number().integer().positive().disallow(Joi.ref("startStationId")).required(),
});

const update = Joi.object({
  name: Joi.string().min(2).max(120),
  time_of_departure: Joi.date().iso(),
  startStationId: Joi.number().integer().positive(),
  endStationId: Joi.number().integer().positive().disallow(Joi.ref("startStationId")),
}).min(1);

// GET /trains?sort=&order=&limit=
const listQuery = Joi.object({
  sort: Joi.string().valid("date","start_station","end_station").default("date"),
  order: Joi.string().valid("asc","desc").default("asc"),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = { create, update, listQuery };
