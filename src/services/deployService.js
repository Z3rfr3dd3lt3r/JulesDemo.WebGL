/**
 * Docker Deployment Service
 *
 * Verwaltet Docker-Container für generierte Websites.
 * Jede Website läuft in einem isolierten Container.
 */

const fs = require('fs').promises;
const path = require('path');

// Port-Range für Container
let currentPort = 8001;
const MAX_PORT = 9000;

// Simulated container registry (für Produktion: echtes Docker)
const containers = new Map();

/**
 * Projekt in Docker-Container deployen
 */
async function deployProject(projectId, projectPath, deploymentId) {
  // Dockerfile erstellen
  const dockerfilePath = path.join(projectPath, 'Dockerfile');
  const dockerfileContent = generateDockerfile();
  await fs.writeFile(dockerfilePath, dockerfileContent);

  // nginx.conf erstellen
  const nginxConfPath = path.join(projectPath, 'nginx.conf');
  const nginxConf = generateNginxConfig();
  await fs.writeFile(nginxConfPath, nginxConf);

  // Port zuweisen
  const port = getNextPort();

  // Container-ID generieren
  const containerId = `web-${projectId.substring(0, 8)}-${Date.now()}`;

  // Container registrieren
  containers.set(containerId, {
    projectId,
    projectPath,
    port,
    status: 'running',
    createdAt: new Date()
  });

  // In Produktion: Docker-Befehle ausführen
  // const result = await executeDockerBuild(projectPath, containerId);
  // await executeDockerRun(containerId, port);

  console.log(`Container deployed: ${containerId} auf Port ${port}`);

  return {
    containerId,
    port,
    url: `http://localhost:${port}`
  };
}

/**
 * Container stoppen
 */
async function stopContainer(containerId) {
  const container = containers.get(containerId);
  if (container) {
    container.status = 'stopped';
    containers.set(containerId, container);
  }

  // In Produktion:
  // await executeCommand(`docker stop ${containerId}`);
  // await executeCommand(`docker rm ${containerId}`);

  console.log(`Container gestoppt: ${containerId}`);
}

/**
 * Container neustarten
 */
async function restartContainer(containerId) {
  const container = containers.get(containerId);
  if (container) {
    container.status = 'running';
    containers.set(containerId, container);
  }

  // In Produktion:
  // await executeCommand(`docker restart ${containerId}`);

  console.log(`Container neugestartet: ${containerId}`);
}

/**
 * Container-Status abrufen
 */
async function getContainerStatus(containerId) {
  const container = containers.get(containerId);
  return container?.status || 'unknown';
}

/**
 * Alle Container eines Benutzers auflisten
 */
async function listUserContainers(userId) {
  const userContainers = [];
  for (const [id, container] of containers) {
    // In echter Implementierung: Filtern nach userId
    userContainers.push({
      id,
      ...container
    });
  }
  return userContainers;
}

/**
 * Dockerfile generieren
 */
function generateDockerfile() {
  return `# AI Website Builder - Generated Dockerfile
FROM nginx:alpine

# Nginx-Konfiguration kopieren
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Website-Dateien kopieren
COPY index.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/

# Zusätzliche HTML-Seiten kopieren (falls vorhanden)
COPY *.html /usr/share/nginx/html/

# Port freigeben
EXPOSE 80

# Health Check
HEALTHCHECK --interval=30s --timeout=3s \\
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

# Nginx starten
CMD ["nginx", "-g", "daemon off;"]
`;
}

/**
 * Nginx-Konfiguration generieren
 */
function generateNginxConfig() {
  return `server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # Gzip aktivieren
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Cache-Header für statische Dateien
    location ~* \\.(css|js|jpg|jpeg|png|gif|ico|svg|woff|woff2)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # SPA-Routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Sicherheitsheader
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
}
`;
}

/**
 * Docker Compose generieren
 */
function generateDockerCompose(projectId, port) {
  return `version: '3.8'

services:
  website:
    build: .
    container_name: web-${projectId}
    ports:
      - "${port}:80"
    restart: unless-stopped
    networks:
      - ai-builder-network
    labels:
      - "ai-builder.project=${projectId}"
      - "ai-builder.managed=true"

networks:
  ai-builder-network:
    external: true
`;
}

/**
 * Nächsten verfügbaren Port holen
 */
function getNextPort() {
  const port = currentPort;
  currentPort++;
  if (currentPort > MAX_PORT) {
    currentPort = 8001;
  }
  return port;
}

/**
 * Docker-Befehl ausführen (für Produktion)
 */
async function executeCommand(command) {
  const { exec } = require('child_process');
  return new Promise((resolve, reject) => {
    exec(command, (error, stdout, stderr) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(stdout);
    });
  });
}

module.exports = {
  deployProject,
  stopContainer,
  restartContainer,
  getContainerStatus,
  listUserContainers,
  generateDockerfile,
  generateNginxConfig,
  generateDockerCompose
};
