const PDFDocument = require('pdfkit');
const Profile = require('../models/Profile');
const Settings = require('../models/Settings');
const Education = require('../models/Education');
const Experience = require('../models/Experience');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Certificate = require('../models/Certificate');

const templates = {
  modern: {
    bodyFont: 'Helvetica',
    headingFont: 'Helvetica-Bold',
    accent: '#2563eb',
    bodySize: 10,
    sectionSize: 13,
  },
  classic: {
    bodyFont: 'Times-Roman',
    headingFont: 'Times-Bold',
    accent: '#111827',
    bodySize: 11,
    sectionSize: 14,
  },
  minimal: {
    bodyFont: 'Helvetica',
    headingFont: 'Helvetica-Bold',
    accent: '#374151',
    bodySize: 9,
    sectionSize: 12,
  },
};

function english(value) {
  if (!value || typeof value.en !== 'string') return '';
  return value.en.trim();
}

function safePdfText(value) {
  return Array.from(String(value || ''))
    .filter((character) => {
      const codePoint = character.codePointAt(0);
      return codePoint === 9
        || codePoint === 10
        || codePoint === 13
        || (codePoint >= 32 && codePoint <= 126)
        || (codePoint >= 160 && codePoint <= 255);
    })
    .join('')
    .trim();
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
  });
}

function textParts(parts) {
  return parts.filter((part) => typeof part === 'string' && part.trim()).join(' | ');
}

async function loadResumeData() {
  const [
    profile,
    settings,
    education,
    experience,
    skills,
    projects,
    certificates,
  ] = await Promise.all([
    Profile.findOne({ singletonKey: 'profile' }),
    Settings.findOne({ singletonKey: 'site' }),
    Education.find({ isVisible: true }).sort({ order: 1, startYear: -1 }),
    Experience.find({ isVisible: true }).sort({ isCurrent: -1, startDate: -1 }),
    Skill.find({ isVisible: true }).sort({ category: 1, order: 1 }),
    Project.find({ isVisible: true, isFeatured: true })
      .sort({ order: 1, createdAt: -1 })
      .limit(4),
    Certificate.find({ isVisible: true }).sort({ order: 1, issueDate: -1 }),
  ]);

  return {
    profile,
    settings,
    education,
    experience,
    skills,
    projects,
    certificates,
  };
}

function addSection(document, title, entries, style) {
  const lines = entries.map(safePdfText).filter(Boolean);
  if (lines.length === 0) return;

  const pageBottom = document.page.height - document.page.margins.bottom;
  if (document.y > pageBottom - 50) document.addPage();

  document.moveDown(0.45);
  document
    .font(style.headingFont)
    .fontSize(style.sectionSize)
    .fillColor(style.accent)
    .text(title);
  document.moveDown(0.18);
  document
    .font(style.bodyFont)
    .fontSize(style.bodySize)
    .fillColor('#111827');
  for (const line of lines) {
    document.text(line, { lineGap: 2 });
  }
}

function buildResume(document, data, template = 'classic') {
  const style = templates[template] || templates.classic;
  const profile = data.profile;
  const settings = data.settings;
  const resumeSettings = settings && settings.resume ? settings.resume : {};
  const showEmail = resumeSettings.showEmail !== false;
  const showPhone = resumeSettings.showPhone === true;

  document.font(style.bodyFont).fontSize(style.bodySize).fillColor('#111827');

  const name = profile ? safePdfText(profile.fullName) : '';
  if (name) {
    document
      .font(style.headingFont)
      .fontSize(24)
      .fillColor(style.accent)
      .text(name, { align: template === 'modern' ? 'center' : 'left' });
  }

  if (profile) {
    const headerDetails = [
      english(profile.headline),
      profile.location,
      showEmail ? profile.email : '',
      showPhone ? profile.phone : '',
    ];
    const header = textParts(headerDetails.map(safePdfText));
    if (header) {
      document.font(style.bodyFont).fontSize(style.bodySize).fillColor('#111827');
      document.text(header, { align: template === 'modern' ? 'center' : 'left' });
    }

    const summary = english(profile.summary) || english(profile.introduction);
    addSection(document, 'Summary', [summary], style);
    addSection(document, 'Career Objective', [english(profile.careerObjective)], style);
  }

  addSection(document, 'Experience', data.experience.map((item) => {
    const role = english(item.role);
    const dateRange = textParts([
      formatDate(item.startDate),
      item.isCurrent ? 'Present' : formatDate(item.endDate),
    ]);
    const lines = [textParts([role, item.organization, item.location, dateRange])];
    for (const responsibility of item.responsibilities) {
      lines.push(english(responsibility));
    }
    if (item.technologies.length > 0) {
      lines.push(`Technologies: ${item.technologies.join(', ')}`);
    }
    return lines.join('\n');
  }), style);

  addSection(document, 'Education', data.education.map((item) => {
    const course = english(item.course);
    const years = textParts([
      String(item.startYear || ''),
      item.endYear === null ? 'Present' : String(item.endYear || ''),
    ]);
    const lines = [textParts([course, item.institution, item.boardOrUniversity, years])];
    if (item.grade) lines.push(textParts([item.gradeType, item.grade]));
    for (const achievement of item.achievements) {
      lines.push(english(achievement));
    }
    return lines.join('\n');
  }), style);

  const skillGroups = new Map();
  for (const skill of data.skills) {
    const group = skillGroups.get(skill.category) || [];
    group.push(skill.name);
    skillGroups.set(skill.category, group);
  }
  addSection(document, 'Skills', [...skillGroups.entries()].map(
    ([category, names]) => `${category}: ${names.join(', ')}`,
  ), style);

  addSection(document, 'Featured Projects', data.projects.map((project) => {
    const lines = [textParts([
      english(project.title),
      english(project.shortDescription),
      project.techStack.join(', '),
    ])];
    return lines.join('\n');
  }), style);

  addSection(document, 'Certificates', data.certificates.map((certificate) => (
    textParts([
      english(certificate.title),
      certificate.issuer,
      formatDate(certificate.issueDate),
      certificate.verificationUrl,
    ])
  )), style);

  return document;
}

module.exports = {
  buildResume,
  createDocument: () => new PDFDocument({ size: 'A4', margin: 48 }),
  loadResumeData,
};
