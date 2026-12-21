// Vercel entry: the backup copy of the API runs here as a serverless function.
// Same Express app and same database as the main server on Render.
module.exports = require('../src/server.js')
