const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/init');
const { authMiddleware } = require('../middleware/auth');
const { writeProjectFile } = require('../utils/fileSystem');
const { generateWebsitePlan, generateCode } = require('../services/aiGenerator');

const router = express.Router();

// Plan generieren basierend auf Prompt
router.post('/plan', authMiddleware, async (req, res) => {
  try {
    const { projectId, prompt } = req.body;

    if (!projectId || !prompt) {
      return res.status(400).json({ error: 'Projekt-ID und Prompt sind erforderlich.' });
    }

    const db = getDatabase();

    // Projekt prüfen
    const project = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    // Plan generieren (KI-Service)
    const plan = await generateWebsitePlan(prompt, project.technology);

    // Plan in DB speichern
    db.prepare(`
      UPDATE projects
      SET prompt = ?, plan_data = ?, status = 'planned', updated_at = datetime('now')
      WHERE id = ?
    `).run(prompt, JSON.stringify(plan), projectId);

    // Generation-Eintrag erstellen
    const generationId = uuidv4();
    db.prepare(`
      INSERT INTO generations (id, project_id, prompt, status, created_at)
      VALUES (?, ?, ?, 'planned', datetime('now'))
    `).run(generationId, projectId, prompt);

    res.json({
      message: 'Plan erstellt!',
      generationId,
      plan
    });
  } catch (error) {
    console.error('Plan-Generierungsfehler:', error);
    res.status(500).json({ error: 'Plan konnte nicht generiert werden.' });
  }
});

// Plan bestätigen und Code generieren
router.post('/confirm', authMiddleware, async (req, res) => {
  try {
    const { projectId, generationId, modifications } = req.body;

    if (!projectId) {
      return res.status(400).json({ error: 'Projekt-ID ist erforderlich.' });
    }

    const db = getDatabase();

    const project = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    if (!project.plan_data) {
      return res.status(400).json({ error: 'Kein Plan vorhanden. Bitte zuerst einen Plan erstellen.' });
    }

    let plan = JSON.parse(project.plan_data);

    // Modifikationen anwenden falls vorhanden
    if (modifications) {
      plan = { ...plan, ...modifications };
      db.prepare("UPDATE projects SET plan_data = ?, updated_at = datetime('now') WHERE id = ?")
        .run(JSON.stringify(plan), projectId);
    }

    // Status aktualisieren
    db.prepare("UPDATE projects SET status = 'generating', updated_at = datetime('now') WHERE id = ?")
      .run(projectId);

    // Code generieren
    const generatedFiles = await generateCode(plan, project.technology);

    // Dateien speichern
    for (const file of generatedFiles) {
      await writeProjectFile(req.user.id, projectId, file.path, file.content);

      // In DB speichern
      const fileId = uuidv4();
      db.prepare(`
        INSERT INTO project_files (id, project_id, file_path, file_type, content, created_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET content = ?, updated_at = datetime('now')
      `).run(fileId, projectId, file.path, file.type, file.content, file.content);
    }

    // Status aktualisieren
    db.prepare("UPDATE projects SET status = 'generated', updated_at = datetime('now') WHERE id = ?")
      .run(projectId);

    // Generation aktualisieren
    if (generationId) {
      db.prepare(`
        UPDATE generations
        SET status = 'completed', response = ?, completed_at = datetime('now')
        WHERE id = ?
      `).run(JSON.stringify(generatedFiles.map(f => f.path)), generationId);
    }

    res.json({
      message: 'Code erfolgreich generiert!',
      files: generatedFiles.map(f => ({ path: f.path, type: f.type })),
      status: 'generated'
    });
  } catch (error) {
    console.error('Code-Generierungsfehler:', error);
    res.status(500).json({ error: 'Code konnte nicht generiert werden.' });
  }
});

// Regenerate einzelne Datei
router.post('/regenerate-file', authMiddleware, async (req, res) => {
  try {
    const { projectId, filePath, instructions } = req.body;

    if (!projectId || !filePath) {
      return res.status(400).json({ error: 'Projekt-ID und Dateipfad sind erforderlich.' });
    }

    const db = getDatabase();

    const project = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    const plan = project.plan_data ? JSON.parse(project.plan_data) : {};

    // Einzelne Datei neu generieren
    const regeneratedFile = await generateCode(
      { ...plan, specificFile: filePath, instructions },
      project.technology,
      true // singleFile mode
    );

    if (regeneratedFile.length > 0) {
      await writeProjectFile(req.user.id, projectId, filePath, regeneratedFile[0].content);

      db.prepare(`
        UPDATE project_files
        SET content = ?, updated_at = datetime('now')
        WHERE project_id = ? AND file_path = ?
      `).run(regeneratedFile[0].content, projectId, filePath);
    }

    res.json({
      message: 'Datei neu generiert!',
      file: regeneratedFile[0]
    });
  } catch (error) {
    console.error('Regenerierungsfehler:', error);
    res.status(500).json({ error: 'Datei konnte nicht regeneriert werden.' });
  }
});

// Generations-Historie
router.get('/history/:projectId', authMiddleware, (req, res) => {
  try {
    const { projectId } = req.params;
    const db = getDatabase();

    const project = db.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    const generations = db.prepare(`
      SELECT id, prompt, status, created_at, completed_at
      FROM generations
      WHERE project_id = ?
      ORDER BY created_at DESC
    `).all(projectId);

    res.json({ generations });
  } catch (error) {
    console.error('Historie-Fehler:', error);
    res.status(500).json({ error: 'Historie konnte nicht abgerufen werden.' });
  }
});

module.exports = router;
