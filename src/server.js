require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const generatorRoutes = require('./routes/generator');
const deployRoutes = require('./routes/deploy');
const { initDatabase } = require('./database/init');
const { ensureDirectories } = require('./utils/fileSystem');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
    },
  },
}));

app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.ALLOWED_ORIGINS?.split(',')
    : '*',
  credentials: true
}));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 Minuten
  max: 100, // Max 100 Anfragen pro Fenster
  message: { error: 'Zu viele Anfragen. Bitte später erneut versuchen.' }
});
app.use('/api/', limiter);

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static Files - Frontend
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/generator', generatorRoutes);
app.use('/api/deploy', deployRoutes);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Frontend SPA Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Ein Fehler ist aufgetreten'
      : err.message
  });
});

// Initialize and Start
async function start() {
  try {
    // Initialize database
    await initDatabase();
    console.log('✓ Datenbank initialisiert');

    // Ensure required directories exist
    await ensureDirectories();
    console.log('✓ Verzeichnisse erstellt');

    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════════╗
║     AI Website Builder - Server gestartet             ║
╠═══════════════════════════════════════════════════════╣
║  🌐 URL:     http://localhost:${PORT}                   ║
║  📁 Modus:   ${process.env.NODE_ENV || 'development'}                        ║
║  🚀 Status:  Bereit                                   ║
╚═══════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Fehler beim Starten:', error);
    process.exit(1);
  }
}

start();
