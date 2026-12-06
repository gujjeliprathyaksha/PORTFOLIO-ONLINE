const Joi = require('joi');
const { language, objectId } = require('./common');

const knowledgeFields = {
  title: Joi.string().trim().min(1).max(150),
  content: Joi.string().trim().min(1).max(2000),
  isVisible: Joi.boolean(),
  order: Joi.number().integer().min(0),
};

const schemas = {
  chat: {
    body: Joi.object({
      message: Joi.string().trim().min(1).max(500).required(),
      language: language.required(),
      history: Joi.array().items(Joi.object({
        role: Joi.string().valid('user', 'assistant').required(),
        text: Joi.string().max(2000).required(),
      })).max(100).default([]),
    }),
  },
  explainProject: {
    body: Joi.object({
      slug: Joi.string().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).required(),
      aspect: Joi.string().valid('objectives', 'technologies', 'architecture', 'features').required(),
      language: language.required(),
    }),
  },
  careerGuidance: {
    body: Joi.object({
      goal: Joi.string().trim().min(1).max(500).required(),
      currentSkills: Joi.array()
        .items(Joi.string().trim().min(1).max(100))
        .max(50)
        .default([]),
      level: Joi.string().trim().min(1).max(80).required(),
      language: language.required(),
    }),
  },
  adminDraft: {
    body: Joi.object({
      kind: Joi.string().valid(
        'project_description',
        'blog',
        'achievement',
        'resume_summary',
        'improve_text',
      ).required(),
      input: Joi.string().trim().min(1).max(5000).required(),
      language: language.required(),
    }),
  },
  knowledgeList: {
    query: Joi.object({
      q: Joi.string().trim().max(100),
      isVisible: Joi.boolean(),
    }),
  },
  knowledgeCreate: {
    body: Joi.object({
      ...knowledgeFields,
      title: knowledgeFields.title.required(),
      content: knowledgeFields.content.required(),
    }),
  },
  knowledgeUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(knowledgeFields).min(1),
  },
  knowledgeId: {
    params: Joi.object({ id: objectId.required() }),
  },
  knowledgeVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      isVisible: Joi.boolean().required(),
    }),
  },
  knowledgeReorder: {
    body: Joi.object({
      items: Joi.array().items(Joi.object({
        id: objectId.required(),
        order: Joi.number().integer().min(0).required(),
      })).min(1).required(),
    }),
  },
};

const careerGuidanceResponse = Joi.object({
  summary: Joi.string().trim().min(1).max(2000).required(),
  topics: Joi.array().items(Joi.string().trim().min(1).max(150)).max(20).required(),
  technologies: Joi.array().items(Joi.string().trim().min(1).max(150)).max(30).required(),
  roadmap: Joi.array().items(Joi.object({
    phase: Joi.string().trim().min(1).max(150).required(),
    duration: Joi.string().trim().min(1).max(100).required(),
    tasks: Joi.array().items(Joi.string().trim().min(1).max(300)).min(1).max(20).required(),
  }).unknown(false)).max(12).required(),
}).unknown(false);

module.exports = { careerGuidanceResponse, schemas };
