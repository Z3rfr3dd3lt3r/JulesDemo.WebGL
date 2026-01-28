const fs = require('fs').promises;
const path = require('path');

const CUSTOMERS_DIR = process.env.CUSTOMERS_DIR || './customers';
const DATA_DIR = './data';

async function ensureDirectories() {
  const dirs = [
    CUSTOMERS_DIR,
    DATA_DIR,
    path.join(CUSTOMERS_DIR, '.templates'),
  ];

  for (const dir of dirs) {
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (error) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
  }
}

async function createUserDirectory(userId) {
  const userDir = path.join(CUSTOMERS_DIR, userId);
  const projectsDir = path.join(userDir, 'projects');

  await fs.mkdir(userDir, { recursive: true });
  await fs.mkdir(projectsDir, { recursive: true });

  return userDir;
}

async function createProjectDirectory(userId, projectId) {
  const projectDir = path.join(CUSTOMERS_DIR, userId, 'projects', projectId);
  const srcDir = path.join(projectDir, 'src');
  const publicDir = path.join(projectDir, 'public');
  const distDir = path.join(projectDir, 'dist');

  await fs.mkdir(projectDir, { recursive: true });
  await fs.mkdir(srcDir, { recursive: true });
  await fs.mkdir(publicDir, { recursive: true });
  await fs.mkdir(distDir, { recursive: true });

  return projectDir;
}

async function writeProjectFile(userId, projectId, filePath, content) {
  const fullPath = path.join(CUSTOMERS_DIR, userId, 'projects', projectId, filePath);
  const dir = path.dirname(fullPath);

  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(fullPath, content, 'utf8');

  return fullPath;
}

async function readProjectFile(userId, projectId, filePath) {
  const fullPath = path.join(CUSTOMERS_DIR, userId, 'projects', projectId, filePath);
  return await fs.readFile(fullPath, 'utf8');
}

async function listProjectFiles(userId, projectId, subPath = '') {
  const dir = path.join(CUSTOMERS_DIR, userId, 'projects', projectId, subPath);

  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
      const relativePath = path.join(subPath, entry.name);
      if (entry.isDirectory()) {
        const subFiles = await listProjectFiles(userId, projectId, relativePath);
        files.push(...subFiles);
      } else {
        files.push(relativePath);
      }
    }

    return files;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

async function deleteProjectDirectory(userId, projectId) {
  const projectDir = path.join(CUSTOMERS_DIR, userId, 'projects', projectId);
  await fs.rm(projectDir, { recursive: true, force: true });
}

function getProjectPath(userId, projectId) {
  return path.join(CUSTOMERS_DIR, userId, 'projects', projectId);
}

module.exports = {
  ensureDirectories,
  createUserDirectory,
  createProjectDirectory,
  writeProjectFile,
  readProjectFile,
  listProjectFiles,
  deleteProjectDirectory,
  getProjectPath,
  CUSTOMERS_DIR
};
