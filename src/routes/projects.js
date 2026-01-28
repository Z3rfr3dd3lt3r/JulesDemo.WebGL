const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/init');
const { authMiddleware } = require('../middleware/auth');
const {
  createProjectDirectory,
  listProjectFiles,
  readProjectFile,
  deleteProjectDirectory,
  getProjectPath
} = require('../utils/fileSystem');

const router = express.Router();

// Alle Projekte des Benutzers
router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDatabase();
    const projects = db.prepare(`
      SELECT id, name, description, status, technology, created_at, updated_at, deployed_at, domain
      FROM projects
      WHERE user_id = ?
      ORDER BY updated_at DESC
    `).all(req.user.id);

    res.json({ projects });
  } catch (error) {
    console.error('Projekte-Abruf-Fehler:', error);
    res.status(500).json({ error: 'Projekte konnten nicht abgerufen werden.' });
  }
});

// Neues Projekt erstellen
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, description, technology = 'html' } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Projektname ist erforderlich.' });
    }

    const db = getDatabase();
    const projectId = uuidv4();

    // Projektverzeichnis erstellen
    await createProjectDirectory(req.user.id, projectId);

    // Projekt in DB speichern
    const stmt = db.prepare(`
      INSERT INTO projects (id, user_id, name, description, technology, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'draft', datetime('now'), datetime('now'))
    `);

    stmt.run(projectId, req.user.id, name, description || null, technology);

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

    res.status(201).json({
      message: 'Projekt erstellt!',
      project
    });
  } catch (error) {
    console.error('Projekt-Erstellungsfehler:', error);
    res.status(500).json({ error: 'Projekt konnte nicht erstellt werden.' });
  }
});

// Einzelnes Projekt abrufen
router.get('/:projectId', authMiddleware, async (req, res) => {
  try {
    const { projectId } = req.params;
    const db = getDatabase();

    const project = db.prepare(`
      SELECT * FROM projects WHERE id = ? AND user_id = ?
    `).get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    // Dateien des Projekts auflisten
    const files = await listProjectFiles(req.user.id, projectId);

    res.json({
      project,
      files,
      path: getProjectPath(req.user.id, projectId)
    });
  } catch (error) {
    console.error('Projekt-Abruf-Fehler:', error);
    res.status(500).json({ error: 'Projekt konnte nicht abgerufen werden.' });
  }
});

// Projekt aktualisieren
router.put('/:projectId', authMiddleware, (req, res) => {
  try {
    const { projectId } = req.params;
    const { name, description, status } = req.body;
    const db = getDatabase();

    // Prüfen ob Projekt dem Benutzer gehört
    const project = db.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    const updates = [];
    const values = [];

    if (name) {
      updates.push('name = ?');
      values.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (status) {
      updates.push('status = ?');
      values.push(status);
    }

    if (updates.length > 0) {
      updates.push("updated_at = datetime('now')");
      values.push(projectId);

      db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const updatedProject = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

    res.json({
      message: 'Projekt aktualisiert.',
      project: updatedProject
    });
  } catch (error) {
    console.error('Projekt-Update-Fehler:', error);
    res.status(500).json({ error: 'Projekt konnte nicht aktualisiert werden.' });
  }
});

// Projekt löschen
router.delete('/:projectId', authMiddleware, async (req, res) => {
  try {
    const { projectId } = req.params;
    const db = getDatabase();

    const project = db.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    // Projektverzeichnis löschen
    await deleteProjectDirectory(req.user.id, projectId);

    // Aus DB löschen
    db.prepare('DELETE FROM projects WHERE id = ?').run(projectId);

    res.json({ message: 'Projekt gelöscht.' });
  } catch (error) {
    console.error('Projekt-Löschfehler:', error);
    res.status(500).json({ error: 'Projekt konnte nicht gelöscht werden.' });
  }
});

// Datei eines Projekts lesen
router.get('/:projectId/files/*', authMiddleware, async (req, res) => {
  try {
    const { projectId } = req.params;
    const filePath = req.params[0];
    const db = getDatabase();

    const project = db.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    const content = await readProjectFile(req.user.id, projectId, filePath);
    res.json({ path: filePath, content });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.status(404).json({ error: 'Datei nicht gefunden.' });
    }
    console.error('Datei-Lese-Fehler:', error);
    res.status(500).json({ error: 'Datei konnte nicht gelesen werden.' });
  }
});

// Prompt speichern
router.post('/:projectId/prompt', authMiddleware, (req, res) => {
  try {
    const { projectId } = req.params;
    const { prompt } = req.body;
    const db = getDatabase();

    const project = db.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    db.prepare("UPDATE projects SET prompt = ?, updated_at = datetime('now') WHERE id = ?")
      .run(prompt, projectId);

    res.json({ message: 'Prompt gespeichert.', prompt });
  } catch (error) {
    console.error('Prompt-Speicher-Fehler:', error);
    res.status(500).json({ error: 'Prompt konnte nicht gespeichert werden.' });
  }
});

module.exports = router;
