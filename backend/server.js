const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const claimsRouter = require('./src/routes/claims');
const trendsRouter = require('./src/routes/trends');
const adminRouter = require('./src/routes/admin');

const app = express();

// Security headers
app.use(helmet());

// Basic rate limiting
const limiter = rateLimit({
	windowMs: 1 * 60 * 1000, // 1 minute
	max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 60,
});
app.use(limiter);

// CORS: restrictable via env `FRONTEND_ORIGIN`
const corsOptions = { origin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000' };
app.use(cors(corsOptions));

app.use(express.json());
app.use(morgan('tiny'));

// Serve frontend static files from the workspace `frontend/` folder
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// Mount routers — these files contain the API endpoints
app.use('/api/claims', claimsRouter);    // -> POST /api/claims  and GET /api/claims/:id
app.use('/api/trends', trendsRouter);    // -> GET /api/trends and GET /api/trends/:id
app.use('/api/admin', adminRouter);      // -> POST /api/admin/override

// Optional health check
app.get('/health', (req, res) => res.json({ ok: true }));

// Serve index.html for root (useful when static middleware doesn't catch it)
app.get('/', (req, res) => res.sendFile(path.join(frontendPath, 'index.html')));

const PORT = process.env.PORT || 3000;
if (require.main === module) {
	app.listen(PORT, () => console.log(`Backend listening on http://localhost:${PORT}`));
}

module.exports = app;
