const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/init');
const { generateToken, authMiddleware } = require('../middleware/auth');
const { createUserDirectory } = require('../utils/fileSystem');

const router = express.Router();

// Registrierung
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // Validierung
    if (!email || !password) {
      return res.status(400).json({ error: 'E-Mail und Passwort sind erforderlich.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Passwort muss mindestens 8 Zeichen lang sein.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Ungültige E-Mail-Adresse.' });
    }

    const db = getDatabase();

    // Prüfen ob E-Mail bereits existiert
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existingUser) {
      return res.status(409).json({ error: 'E-Mail-Adresse bereits registriert.' });
    }

    // Passwort hashen
    const passwordHash = await bcrypt.hash(password, 12);

    // Benutzer erstellen
    const userId = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO users (id, email, password_hash, name, plan, created_at)
      VALUES (?, ?, ?, ?, 'free', datetime('now'))
    `);

    stmt.run(userId, email.toLowerCase(), passwordHash, name || null);

    // Benutzerverzeichnis erstellen
    await createUserDirectory(userId);

    // Token generieren
    const user = { id: userId, email: email.toLowerCase(), plan: 'free' };
    const token = generateToken(user);

    res.status(201).json({
      message: 'Registrierung erfolgreich!',
      user: {
        id: userId,
        email: email.toLowerCase(),
        name: name || null,
        plan: 'free'
      },
      token
    });
  } catch (error) {
    console.error('Registrierungsfehler:', error);
    res.status(500).json({ error: 'Registrierung fehlgeschlagen.' });
  }
});

// Anmeldung
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'E-Mail und Passwort sind erforderlich.' });
    }

    const db = getDatabase();

    // Benutzer suchen
    const user = db.prepare(`
      SELECT id, email, password_hash, name, plan, is_active
      FROM users WHERE email = ?
    `).get(email.toLowerCase());

    if (!user) {
      return res.status(401).json({ error: 'Ungültige Anmeldedaten.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Konto deaktiviert.' });
    }

    // Passwort prüfen
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Ungültige Anmeldedaten.' });
    }

    // Last Login aktualisieren
    db.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?").run(user.id);

    // Token generieren
    const token = generateToken(user);

    res.json({
      message: 'Anmeldung erfolgreich!',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        plan: user.plan
      },
      token
    });
  } catch (error) {
    console.error('Anmeldefehler:', error);
    res.status(500).json({ error: 'Anmeldung fehlgeschlagen.' });
  }
});

// Aktueller Benutzer
router.get('/me', authMiddleware, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      email: req.user.email,
      name: req.user.name,
      plan: req.user.plan
    }
  });
});

// Passwort ändern
router.post('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Aktuelles und neues Passwort sind erforderlich.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Neues Passwort muss mindestens 8 Zeichen lang sein.' });
    }

    const db = getDatabase();
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);

    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Aktuelles Passwort ist falsch.' });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
      .run(newPasswordHash, req.user.id);

    res.json({ message: 'Passwort erfolgreich geändert.' });
  } catch (error) {
    console.error('Passwort-Änderungsfehler:', error);
    res.status(500).json({ error: 'Passwortänderung fehlgeschlagen.' });
  }
});

// Profil aktualisieren
router.put('/profile', authMiddleware, (req, res) => {
  try {
    const { name } = req.body;
    const db = getDatabase();

    db.prepare("UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?")
      .run(name || null, req.user.id);

    res.json({
      message: 'Profil aktualisiert.',
      user: {
        id: req.user.id,
        email: req.user.email,
        name: name || null,
        plan: req.user.plan
      }
    });
  } catch (error) {
    console.error('Profil-Update-Fehler:', error);
    res.status(500).json({ error: 'Profilaktualisierung fehlgeschlagen.' });
  }
});

module.exports = router;
