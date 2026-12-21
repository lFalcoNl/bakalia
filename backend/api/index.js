// Main server (Render): a normal long-running Node process.
// The backup on Vercel starts from api/index.js instead and does not listen on a port.
const app = require('./src/server.js')

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`Server started on port ${PORT}`))

module.exports = app
