const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../database/init');
const { authMiddleware } = require('../middleware/auth');
const { getProjectPath } = require('../utils/fileSystem');
const deployService = require('../services/deployService');

const router = express.Router();

// Projekt deployen
router.post('/:projectId', authMiddleware, async (req, res) => {
  try {
    const { projectId } = req.params;
    const db = getDatabase();

    const project = db.prepare(`
      SELECT * FROM projects WHERE id = ? AND user_id = ?
    `).get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    if (project.status !== 'generated') {
      return res.status(400).json({
        error: 'Projekt muss zuerst generiert werden bevor es deployed werden kann.'
      });
    }

    // Deployment starten
    const deploymentId = uuidv4();
    const projectPath = getProjectPath(req.user.id, projectId);

    // Deployment in DB erstellen
    db.prepare(`
      INSERT INTO deployments (id, project_id, status, created_at)
      VALUES (?, ?, 'pending', datetime('now'))
    `).run(deploymentId, projectId);

    // Async deployment
    deployService.deployProject(projectId, projectPath, deploymentId)
      .then(result => {
        db.prepare(`
          UPDATE deployments
          SET container_id = ?, port = ?, url = ?, status = 'running'
          WHERE id = ?
        `).run(result.containerId, result.port, result.url, deploymentId);

        db.prepare(`
          UPDATE projects
          SET container_id = ?, deployed_at = datetime('now'), status = 'deployed'
          WHERE id = ?
        `).run(result.containerId, projectId);
      })
      .catch(error => {
        console.error('Deployment-Fehler:', error);
        db.prepare(`
          UPDATE deployments SET status = 'failed' WHERE id = ?
        `).run(deploymentId);
      });

    res.json({
      message: 'Deployment gestartet!',
      deploymentId,
      status: 'pending'
    });
  } catch (error) {
    console.error('Deploy-Fehler:', error);
    res.status(500).json({ error: 'Deployment konnte nicht gestartet werden.' });
  }
});

// Deployment-Status abrufen
router.get('/status/:deploymentId', authMiddleware, (req, res) => {
  try {
    const { deploymentId } = req.params;
    const db = getDatabase();

    const deployment = db.prepare(`
      SELECT d.*, p.user_id
      FROM deployments d
      JOIN projects p ON d.project_id = p.id
      WHERE d.id = ? AND p.user_id = ?
    `).get(deploymentId, req.user.id);

    if (!deployment) {
      return res.status(404).json({ error: 'Deployment nicht gefunden.' });
    }

    res.json({ deployment });
  } catch (error) {
    console.error('Status-Fehler:', error);
    res.status(500).json({ error: 'Status konnte nicht abgerufen werden.' });
  }
});

// Alle Deployments eines Projekts
router.get('/project/:projectId', authMiddleware, (req, res) => {
  try {
    const { projectId } = req.params;
    const db = getDatabase();

    // Prüfen ob Projekt dem Benutzer gehört
    const project = db.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, req.user.id);

    if (!project) {
      return res.status(404).json({ error: 'Projekt nicht gefunden.' });
    }

    const deployments = db.prepare(`
      SELECT * FROM deployments
      WHERE project_id = ?
      ORDER BY created_at DESC
    `).all(projectId);

    res.json({ deployments });
  } catch (error) {
    console.error('Deployments-Fehler:', error);
    res.status(500).json({ error: 'Deployments konnten nicht abgerufen werden.' });
  }
});

// Deployment stoppen
router.post('/stop/:deploymentId', authMiddleware, async (req, res) => {
  try {
    const { deploymentId } = req.params;
    const db = getDatabase();

    const deployment = db.prepare(`
      SELECT d.*, p.user_id
      FROM deployments d
      JOIN projects p ON d.project_id = p.id
      WHERE d.id = ? AND p.user_id = ?
    `).get(deploymentId, req.user.id);

    if (!deployment) {
      return res.status(404).json({ error: 'Deployment nicht gefunden.' });
    }

    if (deployment.container_id) {
      await deployService.stopContainer(deployment.container_id);
    }

    db.prepare(`
      UPDATE deployments
      SET status = 'stopped', stopped_at = datetime('now')
      WHERE id = ?
    `).run(deploymentId);

    db.prepare(`
      UPDATE projects SET status = 'generated' WHERE id = ?
    `).run(deployment.project_id);

    res.json({ message: 'Deployment gestoppt.' });
  } catch (error) {
    console.error('Stop-Fehler:', error);
    res.status(500).json({ error: 'Deployment konnte nicht gestoppt werden.' });
  }
});

// Container neustarten
router.post('/restart/:deploymentId', authMiddleware, async (req, res) => {
  try {
    const { deploymentId } = req.params;
    const db = getDatabase();

    const deployment = db.prepare(`
      SELECT d.*, p.user_id
      FROM deployments d
      JOIN projects p ON d.project_id = p.id
      WHERE d.id = ? AND p.user_id = ?
    `).get(deploymentId, req.user.id);

    if (!deployment) {
      return res.status(404).json({ error: 'Deployment nicht gefunden.' });
    }

    if (deployment.container_id) {
      await deployService.restartContainer(deployment.container_id);

      db.prepare(`
        UPDATE deployments SET status = 'running' WHERE id = ?
      `).run(deploymentId);
    }

    res.json({ message: 'Container neugestartet.' });
  } catch (error) {
    console.error('Restart-Fehler:', error);
    res.status(500).json({ error: 'Container konnte nicht neugestartet werden.' });
  }
});

module.exports = router;
