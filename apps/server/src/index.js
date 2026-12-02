// Starts the SafeTag server.
require('dotenv').config(); // loads values from .env into process.env
const { createApp } = require('./app');
const { jwtSecret } = require('./middleware/auth');
const { scheduleCleanup } = require('./services/cleanup');

jwtSecret(); // stop right away if JWT_SECRET is missing, instead of on the first login

const PORT = Number(process.env.PORT) || 3000;
createApp().listen(PORT, () => console.log(`SafeTag server listening on http://localhost:${PORT}`));
scheduleCleanup();
