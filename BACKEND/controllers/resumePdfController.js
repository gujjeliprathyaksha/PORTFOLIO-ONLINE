const resumePdfService = require('../services/resumePdfService');

async function generateResume(req, res, next) {
  const data = await resumePdfService.loadResumeData();
  const document = resumePdfService.createDocument();
  let errorHandled = false;

  document.on('error', (error) => {
    if (errorHandled) return;
    errorHandled = true;
    if (res.headersSent) {
      res.destroy(error);
    } else {
      next(error);
    }
  });

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': 'attachment; filename=resume.pdf',
  });
  document.pipe(res);

  try {
    resumePdfService.buildResume(document, data, req.query.template);
    document.end();
  } catch (error) {
    if (errorHandled) return;
    errorHandled = true;
    document.unpipe(res);
    if (res.headersSent) {
      res.destroy(error);
    } else {
      next(error);
    }
  }
}

module.exports = { generateResume };
