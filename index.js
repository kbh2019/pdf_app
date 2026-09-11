const { createApp } = require('./app');
const { generatePdf } = require('./lib/pdf');

const PORT = Number(process.env.PORT) || 3000;

let app;
try {
  app = createApp({ generatePdf });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const server = app.listen(PORT, () => {
  console.log(`HTML to PDF service listening on port ${PORT}`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = { app, server };
