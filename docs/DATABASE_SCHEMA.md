# Database Schema

The API uses MongoDB through Mongoose. Every collection has MongoDB's default
`_id` index. Unless noted otherwise, timestamps-enabled schemas also have
`createdAt` and `updatedAt`; fields not marked required are optional or have a
schema default. Asset and localized-text objects are embedded schemas, not
collections.

## Collections and fields

| Model / collection | Fields |
|---|---|
| `Admin` / `admins` | `name` (required string), `email` (required, unique, lowercase string), `passwordHash` (required, excluded from queries by default), `role` (`superadmin` or `admin`), `isActive`, `mustChangePassword`, `failedLoginAttempts`, `lockUntil`, `lastLoginAt`, `resetTokenHash` (excluded by default), `resetTokenExpires` (excluded by default), `refreshTokenVersion` (excluded by default), timestamps. JSON output removes password, reset-token, lockout, and refresh-version fields. |
| `RefreshToken` / `refreshtokens` | `admin` (Admin ObjectId), `tokenHash` (required, unique, excluded by default), `generation`, `expiresAt`, `revokedAt`, `replacedBy` (RefreshToken ObjectId), timestamps. |
| `ActivityLog` / `activitylogs` | `actor` (nullable Admin ObjectId), `action`, `entityType`, `entityId` (nullable ObjectId), `meta` (Mixed object), `ip`, `userAgent`, `createdAt`. No `updatedAt`. |
| `Profile` / `profiles` | `singletonKey` (unique, immutable, hidden from queries by default), `fullName`, `headline`, `introduction`, `careerObjective`, `summary` (localized `{ en, te, hi }` strings), `location`, `languagesKnown` (strings), `email`, `phone`, `showPhone`, `photo` (nullable asset), `socialLinks` (`platform`, `url`, `label`), timestamps. Asset fields: `url`, `publicId`, `resourceType`, `alt`, `width`, `height`, `format`, `bytes`. |
| `Settings` / `settings` | `singletonKey` (unique, immutable, hidden from queries by default), `siteTitle` (localized), `defaultLanguage`, `enabledLanguages`, `theme.defaultMode`, `theme.accentColor`, `githubUsername`, `features.blog`, `features.terminal`, `features.voice`, `features.github`, `features.aiAssistant`, `contact.notificationEmail`, `resume.defaultTemplate`, `resume.showEmail`, `resume.showPhone`, `aiSettings.assistantName`, `aiSettings.extraInstructions`, `aiSettings.maxHistory`, timestamps. |
| `Translation` / `translations` | `lang` (`en`, `te`, or `hi`, unique), `entries` (Mixed flat key/value object), timestamps. |
| `Skill` / `skills` | `name`, `category` (`frontend`, `backend`, `database`, `programming`, `tools`, `soft`), `level` (0–100), `levelLabel` (`beginner`, `intermediate`, `advanced`, `expert`), `status` (`using`, `learning`, `mastered`), `icon`, `order`, `isVisible`, timestamps. |
| `Project` / `projects` | `title` (localized; English required), `slug` (unique, immutable), `shortDescription`, `description`, `category`, `techStack`, `features` (localized strings), `challenges` (`challenge`, `solution`, localized), `architecture`, `caseStudy`, `screenshots` (assets, maximum 8), `architectureImage` (nullable asset), `githubUrl`, `liveUrl`, `status` (`completed` or `in-progress`), `startDate`, `endDate`, `isFeatured`, `isVisible`, `order`, timestamps. Project assets also have required `url`, `publicId`, `resourceType`, `format`, and `bytes`; `alt`, `width`, and `height` are optional. |
| `Education` / `education` | `level` (`school`, `intermediate`, `graduation`, `postgraduation`, `other`), `institution`, `boardOrUniversity`, `course` (localized), `department`, `startYear`, nullable `endYear`, `grade`, `gradeType` (`cgpa`, `percentage`, `grade`), `achievements` (localized strings), `description` (localized), `order`, `isVisible`, timestamps. |
| `Certificate` / `certificates` | `title` (localized), `issuer`, `issueDate`, nullable `expiryDate`, `credentialId`, `verificationUrl`, nullable `image` and `file` assets, `category`, `order`, `isVisible`, timestamps. Asset fields: `url`, `publicId`, `resourceType`, `format`, `bytes`, `alt`, `width`, `height`. |
| `Achievement` / `achievements` | `title` (localized), `type` (`hackathon`, `training`, `award`, `competition`, `milestone`), `date`, `organization`, `description` (localized), nullable `image` asset, `order`, `isVisible`, timestamps. |
| `CareerMilestone` / `careermilestones` | `type` (`course_completed`, `currently_learning`, `goal_completed`, `upcoming_goal`, `milestone`), `title` and `description` (localized), `progress` (0–100), `date`, nullable `targetDate`, `order`, `isVisible`, timestamps. |
| `Experience` / `experiences` | `type` (`internship`, `training`, `work`, `freelance`), `organization`, `role` (localized), `location`, `startDate`, nullable `endDate`, `isCurrent`, `responsibilities` (localized strings), `technologies`, `order`, `isVisible`, timestamps. |
| `Resume` / `resumes` | `title`, `versionLabel`, `file` asset (`url`, `publicId`, `resourceType`, `format`, `bytes`, `alt`), `isActive`, `notes`, timestamps. At most one active resume is enforced by a partial unique index. |
| `Blog` / `blogs` | `title` (localized), `slug` (unique, immutable), `excerpt` and `content` (localized), nullable `coverImage` asset (`url`, `publicId`, `resourceType`, `format`, `bytes`, `alt`), `category`, `tags`, `status` (`draft` or `published`), nullable `publishedAt`, computed `readingTime`, timestamps. |
| `Message` / `messages` | `type` (`contact`, `recruiter`, `collaboration`), `name`, `email`, `subject`, plain-text `message`, `company`, `status` (`new`, `read`, `replied`, `archived`), `replies` (`body`, `sentBy` Admin ObjectId, `sentAt`), timestamps. |
| `Notification` / `notifications` | `type`, `title`, `body`, `link`, `entityId`, `isRead`, `createdAt`. No `updatedAt`. |
| `AIKnowledge` / `aiknowledges` | `title` (maximum 150 characters), `content` (maximum 2,000 characters), `isVisible`, `order`, timestamps. |
| `ContentVersion` / `contentversions` | `model`, `docId`, `version`, `data` (Mixed previous document state), `changedBy` Admin ObjectId, `changeNote` (maximum 500 characters), `createdAt`. No `updatedAt`; snapshots are trimmed to the newest 20 per document. |
| `AnalyticsEvent` / `analyticsevents` | `type` (`page_view`, `project_view`, `blog_view`, `resume_download`, `github_click`, `linkedin_click`, `contact_submit`, `ai_chat`), `target` (maximum 120 characters), `section` (maximum 120 characters), `referrerHost` (maximum 253 characters), UTC `day` (`YYYY-MM-DD`), `createdAt`. No `updatedAt` or version key. No IP, user agent, or visitor identifier is stored. |

`localized` values use only `en`, `te`, and `hi`. Asset subdocuments are
embedded in their owning content documents; there is no standalone Asset
collection. The health endpoint and optional Redis cache do not create
MongoDB collections.

## Indexes

The following are explicit schema indexes in addition to the default `_id_`
index. Unique fields also create unique indexes.

| Model | Index |
|---|---|
| `Admin` | `{ email: 1 }` unique |
| `RefreshToken` | `{ admin: 1 }`; `{ tokenHash: 1 }` unique; `{ expiresAt: 1 }` TTL (`expireAfterSeconds: 0`) |
| `ActivityLog` | `{ createdAt: -1 }`; `{ actor: 1 }` |
| `Profile` | `{ singletonKey: 1 }` unique |
| `Settings` | `{ singletonKey: 1 }` unique |
| `Translation` | `{ lang: 1 }` unique |
| `Skill` | `{ isVisible: 1, order: 1 }` |
| `Project` | `{ slug: 1 }` unique; `{ isVisible: 1, order: 1 }`; `{ isVisible: 1, slug: 1 }`; `{ title.en: 1 }` |
| `Education` | `{ isVisible: 1, order: 1, startYear: -1 }` |
| `Certificate` | `{ isVisible: 1, order: 1 }`; `{ title.en: 1, issuer: 1 }` |
| `Achievement` | `{ isVisible: 1, date: -1 }`; `{ type: 1, isVisible: 1 }` |
| `CareerMilestone` | `{ isVisible: 1, type: 1, order: 1 }` |
| `Experience` | `{ isVisible: 1, isCurrent: -1, startDate: -1 }`; `{ type: 1, isVisible: 1 }` |
| `Resume` | `{ isActive: 1 }` unique where `isActive: true` |
| `Blog` | `{ slug: 1 }` unique; `{ status: 1, publishedAt: -1 }`; `{ status: 1, category: 1, publishedAt: -1 }`; `{ tags: 1 }`; `{ title.en: 1 }` |
| `Message` | `{ createdAt: -1 }`; `{ type: 1, status: 1, createdAt: -1 }`; `{ email: 1 }` |
| `Notification` | `{ isRead: 1, createdAt: -1 }` |
| `AIKnowledge` | `{ isVisible: 1, order: 1 }` |
| `ContentVersion` | `{ model: 1, docId: 1, version: 1 }` unique; `{ model: 1, docId: 1, createdAt: -1 }` |
| `AnalyticsEvent` | `{ createdAt: 1 }` TTL (`expireAfterSeconds: 34,560,000`); `{ type: 1, createdAt: -1 }`; `{ day: 1, type: 1 }` |

`Profile` and `Settings` are singleton documents enforced by their unique
`singletonKey`. `Resume` permits only one active document. Public queries
filter content by visibility or publication state as described in
[API_CONTRACT.md](./API_CONTRACT.md).
