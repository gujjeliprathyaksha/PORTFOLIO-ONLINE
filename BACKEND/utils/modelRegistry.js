const Achievement = require('../models/Achievement');
const AIKnowledge = require('../models/AIKnowledge');
const Blog = require('../models/Blog');
const CareerMilestone = require('../models/CareerMilestone');
const Certificate = require('../models/Certificate');
const Education = require('../models/Education');
const Experience = require('../models/Experience');
const Profile = require('../models/Profile');
const Project = require('../models/Project');
const Resume = require('../models/Resume');
const Settings = require('../models/Settings');
const Skill = require('../models/Skill');
const Translation = require('../models/Translation');
const Testimonial = require('../models/Testimonial');
const Service = require('../models/Service');
const CustomSection = require('../models/CustomSection');
const GithubConnection = require('../models/GithubConnection');
const { JobApplication } = require('../models/JobApplication');
const ContentReport = require('../models/ContentReport');

const modelRegistry = Object.freeze({
  Achievement,
  AIKnowledge,
  Blog,
  CareerMilestone,
  Certificate,
  Education,
  Experience,
  Profile,
  Project,
  Resume,
  Settings,
  Skill,
  Translation,
  Testimonial,
  Service,
  CustomSection,
  JobApplication,
  GithubConnection,
  ContentReport,
});

function getModel(modelName) {
  return Object.prototype.hasOwnProperty.call(modelRegistry, modelName)
    ? modelRegistry[modelName]
    : null;
}

module.exports = { getModel, modelRegistry };
