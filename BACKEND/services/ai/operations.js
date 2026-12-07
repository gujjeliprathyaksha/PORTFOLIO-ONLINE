const Joi = require('joi');
const provider = require('./provider');
const ApiError = require('../../utils/ApiError');
const { sanitizeText } = require('../../utils/sanitizeText');

const LANGUAGE_NAMES = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
};

const operationSchemas = {
  about: Joi.object({
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(50).required(),
    tone: Joi.string().trim().min(1).max(100).default('professional'),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  project_description: Joi.object({
    name: Joi.string().trim().min(1).max(200).required(),
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(50).required(),
    tone: Joi.string().trim().min(1).max(100).default('professional'),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  readme: Joi.object({
    name: Joi.string().trim().min(1).max(200).required(),
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  resume_review: Joi.object({
    resumeText: Joi.string().trim().min(20).max(15000).required(),
    targetRole: Joi.string().trim().max(200).allow('').default(''),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  resume_generator: Joi.object({
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    targetRole: Joi.string().trim().min(1).max(200).required(),
    tone: Joi.string().trim().min(1).max(100).default('professional'),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  portfolio_improvements: Joi.object({
    portfolioFacts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    goal: Joi.string().trim().min(1).max(500).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  learning_recommendations: Joi.object({
    goal: Joi.string().trim().min(1).max(500).required(),
    currentSkills: Joi.array().items(Joi.string().trim().min(1).max(100)).max(100).default([]),
    level: Joi.string().trim().min(1).max(80).required(),
    hoursPerWeek: Joi.number().integer().min(1).max(80).default(5),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  digital_identity_review: Joi.object({
    professionalFacts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    connectedPlatforms: Joi.array().items(Joi.string().trim().min(1).max(100)).max(30).default([]),
    connectedPlatformsComplete: Joi.boolean().required(),
    goal: Joi.string().trim().min(1).max(500).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  linkedin_headline: Joi.object({
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(50).required(),
    targetRole: Joi.string().trim().min(1).max(200).required(),
    tone: Joi.string().trim().min(1).max(100).default('professional'),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  personal_branding_strategy: Joi.object({
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    goal: Joi.string().trim().min(1).max(500).required(),
    audience: Joi.string().trim().min(1).max(300).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  skill_highlights: Joi.object({
    skills: Joi.array().items(Joi.string().trim().min(1).max(100)).min(1).max(100).required(),
    targetRole: Joi.string().trim().min(1).max(200).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  skill_gap: Joi.object({
    currentSkills: Joi.array().items(Joi.string().trim().min(1).max(100)).max(100).default([]),
    targetRole: Joi.string().trim().min(1).max(200).required(),
    jobDescription: Joi.string().trim().max(10000).allow('').default(''),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  interview_prep: Joi.object({
    role: Joi.string().trim().min(1).max(200).required(),
    level: Joi.string().trim().min(1).max(80).required(),
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).max(100).default([]),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  mock_interview: Joi.object({
    role: Joi.string().trim().min(1).max(200).required(),
    level: Joi.string().trim().min(1).max(80).required(),
    answers: Joi.array().items(Joi.string().trim().max(3000)).max(20).default([]),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  cover_letter: Joi.object({
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    jobDescription: Joi.string().trim().min(20).max(10000).required(),
    company: Joi.string().trim().min(1).max(200).required(),
    role: Joi.string().trim().min(1).max(200).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  job_description: Joi.object({
    jobDescription: Joi.string().trim().min(20).max(10000).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  application_assistance: Joi.object({
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    jobDescription: Joi.string().trim().min(20).max(10000).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  linkedin_post: Joi.object({
    facts: Joi.array().items(Joi.string().trim().min(1).max(500)).min(1).max(100).required(),
    topic: Joi.string().trim().min(1).max(200).required(),
    tone: Joi.string().trim().min(1).max(100).default('professional'),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
  career_roadmap: Joi.object({
    goal: Joi.string().trim().min(1).max(500).required(),
    currentSkills: Joi.array().items(Joi.string().trim().min(1).max(100)).max(100).default([]),
    level: Joi.string().trim().min(1).max(80).required(),
    language: Joi.string().valid('en', 'te', 'hi').required(),
  }),
};

const taskInstructions = {
  about: 'Write a portfolio About section',
  project_description: 'Write a project description',
  readme: 'Write a README draft',
  resume_review: 'Review and improve the supplied resume text',
  resume_generator: 'Draft a role-targeted resume using only the supplied facts',
  portfolio_improvements: 'Suggest portfolio improvements grounded only in supplied portfolio facts',
  learning_recommendations: 'Recommend a learning plan based only on the supplied goal, skills, level, and time',
  digital_identity_review: 'Review the supplied digital identity facts and account list without inferring unlisted connections',
  linkedin_headline: 'Draft LinkedIn headline options using only the supplied facts',
  personal_branding_strategy: 'Draft a personal branding strategy using only the supplied facts and audience',
  skill_highlights: 'Recommend which supplied skills to highlight for the target role',
  skill_gap: 'Analyze only the supplied skills and target role/job description',
  interview_prep: 'Prepare interview questions and preparation guidance',
  mock_interview: 'Conduct a mock interview as questions and concise feedback',
  cover_letter: 'Write a cover-letter draft',
  job_description: 'Analyze the supplied job description',
  application_assistance: 'Draft application assistance using only supplied facts',
  linkedin_post: 'Write a LinkedIn post draft',
  career_roadmap: 'Write a learning roadmap',
};

function validateOperation(operation, input) {
  const schema = operationSchemas[operation];
  if (!schema) throw new ApiError(400, 'VALIDATION_ERROR', 'Unsupported AI operation');
  const result = schema.validate(input, { abortEarly: false, convert: true });
  if (result.error) throw new ApiError(400, 'VALIDATION_ERROR', 'AI operation input is invalid');
  return result.value;
}

function plainOutput(text) {
  const output = sanitizeText(text).trim();
  if (!output) {
    throw new ApiError(502, 'AI_BAD_RESPONSE', 'AI returned no usable draft');
  }
  return output;
}

async function generateOperation(operation, input) {
  const validated = validateOperation(operation, input);
  const language = LANGUAGE_NAMES[validated.language];
  const systemInstruction = [
    `Task: ${taskInstructions[operation]}.`,
    `Reply in ${language}.`,
    'Use only facts supplied in the request.',
    'Do not claim that facts came from LinkedIn, GitHub, a resume, or any source that was not supplied.',
    'Do not invent experience, dates, employers, achievements, qualifications, or skills.',
    'Clearly distinguish suggestions and estimates from known facts.',
    'For learning recommendations, do not claim a specific course, credential, or provider is available unless it was supplied.',
    'For digital identity reviews, only call platforms missing when connectedPlatformsComplete is true; otherwise state that the supplied list may be incomplete.',
    'For skill highlights, select only from the supplied skills and do not claim unprovided evidence of proficiency.',
    'Return only the draft or analysis. It is not saved automatically.',
  ].join('\n');

  let result;
  try {
    result = await provider.generate({
      systemInstruction,
      messages: [{
        role: 'user',
        text: JSON.stringify(validated),
      }],
      maxTokens: 2000,
    });
  } catch (error) {
    if (error.message === 'Gemini request timed out') {
      throw new ApiError(504, 'AI_TIMEOUT', 'AI service timed out');
    }
    throw new ApiError(503, 'AI_UNAVAILABLE', 'AI service is unavailable');
  }

  if (typeof result !== 'string') {
    throw new ApiError(502, 'AI_BAD_RESPONSE', 'AI returned a malformed draft');
  }
  return {
    operation,
    draft: plainOutput(result),
    saved: false,
  };
}

module.exports = {
  generateOperation,
  operationSchemas,
  validateOperation,
};
