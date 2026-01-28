/**
 * AI Website Builder - Frontend Application
 */

// State
const state = {
    user: null,
    token: localStorage.getItem('token'),
    currentProject: null,
    currentPlan: null,
    generationId: null,
    projects: []
};

// API Base URL
const API_URL = '/api';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
});

// Check Authentication
async function checkAuth() {
    if (state.token) {
        try {
            const response = await fetch(`${API_URL}/auth/me`, {
                headers: { 'Authorization': `Bearer ${state.token}` }
            });

            if (response.ok) {
                const data = await response.json();
                state.user = data.user;
                showDashboard();
                loadProjects();
            } else {
                logout();
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            logout();
        }
    }
    updateNavigation();
}

// Setup Event Listeners
function setupEventListeners() {
    // Project Form
    document.getElementById('projectForm')?.addEventListener('submit', handleProjectCreate);

    // Profile Form
    document.getElementById('profileForm')?.addEventListener('submit', handleProfileUpdate);

    // Password Form
    document.getElementById('passwordForm')?.addEventListener('submit', handlePasswordChange);

    // Sidebar Navigation
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = e.currentTarget.dataset.view;
            showView(view);
        });
    });
}

// Update Navigation
function updateNavigation() {
    const navRight = document.getElementById('navRight');

    if (state.user) {
        navRight.innerHTML = `
            <div class="user-menu" onclick="toggleUserMenu()">
                <div class="user-avatar">${state.user.name?.[0] || state.user.email[0].toUpperCase()}</div>
                <span>${state.user.name || state.user.email.split('@')[0]}</span>
            </div>
            <button class="btn btn-outline btn-sm" onclick="logout()">Abmelden</button>
        `;
    } else {
        navRight.innerHTML = `
            <button class="btn btn-outline" onclick="showAuthModal('login')">Anmelden</button>
            <button class="btn btn-primary" onclick="showAuthModal('register')">Registrieren</button>
        `;
    }
}

// Show Dashboard
function showDashboard() {
    document.getElementById('landingPage').classList.add('hidden');
    document.getElementById('howItWorks').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    document.getElementById('mainContent').classList.add('hidden');

    // Load settings
    if (state.user) {
        document.getElementById('settingsName').value = state.user.name || '';
        document.getElementById('settingsEmail').value = state.user.email;
    }
}

// Show Landing Page
function showLandingPage() {
    document.getElementById('landingPage').classList.remove('hidden');
    document.getElementById('howItWorks').classList.remove('hidden');
    document.getElementById('dashboard').classList.add('hidden');
    document.getElementById('mainContent').classList.remove('hidden');
}

// Auth Modal
function showAuthModal(type) {
    const modal = document.getElementById('authModal');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    modal.classList.remove('hidden');

    if (type === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
    }
}

function closeAuthModal() {
    document.getElementById('authModal').classList.add('hidden');
}

// Handle Login
async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            state.token = data.token;
            state.user = data.user;
            localStorage.setItem('token', data.token);
            closeAuthModal();
            showDashboard();
            loadProjects();
            updateNavigation();
            showToast('Erfolgreich angemeldet!', 'success');
        } else {
            showToast(data.error || 'Anmeldung fehlgeschlagen', 'error');
        }
    } catch (error) {
        showToast('Verbindungsfehler', 'error');
    }
}

// Handle Register
async function handleRegister(e) {
    e.preventDefault();

    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            state.token = data.token;
            state.user = data.user;
            localStorage.setItem('token', data.token);
            closeAuthModal();
            showDashboard();
            loadProjects();
            updateNavigation();
            showToast('Willkommen! Ihr Konto wurde erstellt.', 'success');
        } else {
            showToast(data.error || 'Registrierung fehlgeschlagen', 'error');
        }
    } catch (error) {
        showToast('Verbindungsfehler', 'error');
    }
}

// Logout
function logout() {
    state.token = null;
    state.user = null;
    state.projects = [];
    localStorage.removeItem('token');
    showLandingPage();
    updateNavigation();
}

// API Helper
async function apiRequest(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (state.token) {
        headers['Authorization'] = `Bearer ${state.token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'API Fehler');
    }

    return data;
}

// Load Projects
async function loadProjects() {
    try {
        const data = await apiRequest('/projects');
        state.projects = data.projects;
        renderProjects();
    } catch (error) {
        showToast('Projekte konnten nicht geladen werden', 'error');
    }
}

// Render Projects
function renderProjects() {
    const container = document.getElementById('projectsList');

    if (state.projects.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📁</div>
                <h3>Noch keine Projekte</h3>
                <p>Erstellen Sie Ihr erstes Projekt mit KI-Unterstützung</p>
                <button class="btn btn-primary" onclick="showView('new-project')" style="margin-top: 1rem">
                    + Neues Projekt
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = state.projects.map(project => `
        <div class="project-card" onclick="openProject('${project.id}')">
            <h3>${escapeHtml(project.name)}</h3>
            <p>${escapeHtml(project.description || 'Keine Beschreibung')}</p>
            <div class="project-meta">
                <span class="project-status status-${project.status}">${formatStatus(project.status)}</span>
                <span>${formatDate(project.updated_at)}</span>
            </div>
        </div>
    `).join('');
}

// Show View
function showView(viewName) {
    // Update sidebar
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === viewName);
    });

    // Hide all views
    document.querySelectorAll('.view').forEach(view => {
        view.classList.add('hidden');
    });

    // Show selected view
    const viewMap = {
        'projects': 'projectsView',
        'new-project': 'newProjectView',
        'settings': 'settingsView',
        'project-detail': 'projectDetailView'
    };

    const viewId = viewMap[viewName];
    if (viewId) {
        document.getElementById(viewId).classList.remove('hidden');
    }

    // Reset wizard on new project
    if (viewName === 'new-project') {
        resetWizard();
    }
}

// Reset Wizard
function resetWizard() {
    state.currentProject = null;
    state.currentPlan = null;
    state.generationId = null;

    document.getElementById('projectForm').reset();
    document.getElementById('promptInput').value = '';

    document.querySelectorAll('.wizard-step').forEach((step, index) => {
        step.classList.toggle('hidden', index !== 0);
    });
}

// Go to Step
function goToStep(stepNumber) {
    document.querySelectorAll('.wizard-step').forEach((step, index) => {
        step.classList.toggle('hidden', index !== stepNumber - 1);
    });
}

// Handle Project Create
async function handleProjectCreate(e) {
    e.preventDefault();

    const name = document.getElementById('projectName').value;
    const description = document.getElementById('projectDescription').value;
    const technology = document.getElementById('projectTech').value;

    try {
        const data = await apiRequest('/projects', {
            method: 'POST',
            body: JSON.stringify({ name, description, technology })
        });

        state.currentProject = data.project;
        showToast('Projekt erstellt!', 'success');
        goToStep(2);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Add Suggestion
function addSuggestion(text) {
    const textarea = document.getElementById('promptInput');
    textarea.value = textarea.value.trim() + ' ' + text;
    textarea.focus();
}

// Generate Plan
async function generatePlan() {
    const prompt = document.getElementById('promptInput').value.trim();

    if (!prompt) {
        showToast('Bitte geben Sie eine Beschreibung ein', 'warning');
        return;
    }

    try {
        showToast('Plan wird generiert...', 'success');

        const data = await apiRequest('/generator/plan', {
            method: 'POST',
            body: JSON.stringify({
                projectId: state.currentProject.id,
                prompt
            })
        });

        state.currentPlan = data.plan;
        state.generationId = data.generationId;
        renderPlanPreview(data.plan);
        goToStep(3);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Render Plan Preview
function renderPlanPreview(plan) {
    const container = document.getElementById('planPreview');

    container.innerHTML = `
        <div class="plan-section">
            <h4>Titel</h4>
            <p>${escapeHtml(plan.title)}</p>
        </div>
        <div class="plan-section">
            <h4>Beschreibung</h4>
            <p>${escapeHtml(plan.description)}</p>
        </div>
        <div class="plan-section">
            <h4>Sektionen</h4>
            <ul>
                ${plan.structure.sections.map(s => `<li>${capitalizeFirst(s)}</li>`).join('')}
            </ul>
        </div>
        <div class="plan-section">
            <h4>Features</h4>
            <ul>
                ${plan.features.length > 0
                    ? plan.features.map(f => `<li>${capitalizeFirst(f)}</li>`).join('')
                    : '<li>Standard-Features</li>'}
            </ul>
        </div>
        <div class="plan-section">
            <h4>Farben</h4>
            <div class="plan-colors">
                <div class="color-swatch" style="background: ${plan.style.primaryColor}" title="Primärfarbe"></div>
                <div class="color-swatch" style="background: ${plan.style.secondaryColor}" title="Sekundärfarbe"></div>
            </div>
        </div>
        <div class="plan-section">
            <h4>Theme</h4>
            <p>${capitalizeFirst(plan.style.theme)}</p>
        </div>
    `;
}

// Confirm and Generate
async function confirmAndGenerate() {
    try {
        goToStep(4);

        // Simulate progress
        const progressFill = document.getElementById('progressFill');
        const progressStatus = document.getElementById('progressStatus');

        const steps = [
            { progress: 20, text: 'Struktur wird erstellt...' },
            { progress: 40, text: 'HTML wird generiert...' },
            { progress: 60, text: 'CSS Styles werden erstellt...' },
            { progress: 80, text: 'JavaScript wird hinzugefügt...' },
            { progress: 100, text: 'Finalisierung...' }
        ];

        let stepIndex = 0;
        const interval = setInterval(() => {
            if (stepIndex < steps.length) {
                progressFill.style.width = steps[stepIndex].progress + '%';
                progressStatus.textContent = steps[stepIndex].text;
                stepIndex++;
            }
        }, 500);

        const data = await apiRequest('/generator/confirm', {
            method: 'POST',
            body: JSON.stringify({
                projectId: state.currentProject.id,
                generationId: state.generationId
            })
        });

        clearInterval(interval);
        progressFill.style.width = '100%';

        // Show success
        renderGeneratedFiles(data.files);
        goToStep(5);
        loadProjects();
    } catch (error) {
        showToast(error.message, 'error');
        goToStep(3);
    }
}

// Render Generated Files
function renderGeneratedFiles(files) {
    const container = document.getElementById('generatedFiles');

    container.innerHTML = files.map(file => `
        <div class="file-item">
            <span>${getFileIcon(file.type)}</span>
            <span>${file.path}</span>
        </div>
    `).join('');
}

// View Project
function viewProject() {
    openProject(state.currentProject.id);
}

// Open Project
async function openProject(projectId) {
    try {
        const data = await apiRequest(`/projects/${projectId}`);
        state.currentProject = data.project;

        document.getElementById('projectDetailTitle').textContent = data.project.name;

        // Update deploy button
        const deployBtn = document.getElementById('deployBtn');
        if (data.project.status === 'deployed') {
            deployBtn.textContent = 'Neu deployen';
        } else {
            deployBtn.textContent = 'Deployen';
        }

        // Render files
        renderProjectFiles(data.files);

        showView('project-detail');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Render Project Files
function renderProjectFiles(files) {
    const container = document.getElementById('projectFiles');

    if (files.length === 0) {
        container.innerHTML = '<p class="empty-state">Keine Dateien</p>';
        return;
    }

    container.innerHTML = files.map(file => `
        <div class="file-item" onclick="loadFile('${file}')">
            <span>${getFileIcon(getFileType(file))}</span>
            <span>${file}</span>
        </div>
    `).join('');
}

// Load File
async function loadFile(filePath) {
    try {
        const data = await apiRequest(`/projects/${state.currentProject.id}/files/${filePath}`);

        document.getElementById('currentFileName').textContent = filePath;
        document.getElementById('codePreview').textContent = data.content;

        // Update active state
        document.querySelectorAll('#projectFiles .file-item').forEach(item => {
            item.classList.toggle('active', item.textContent.includes(filePath));
        });
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Copy Code
function copyCode() {
    const code = document.getElementById('codePreview').textContent;
    navigator.clipboard.writeText(code);
    showToast('Code kopiert!', 'success');
}

// Deploy Project
async function deployProject() {
    await deployCurrentProject();
}

// Deploy Current Project
async function deployCurrentProject() {
    if (!state.currentProject) return;

    try {
        showToast('Deployment wird gestartet...', 'success');

        const data = await apiRequest(`/deploy/${state.currentProject.id}`, {
            method: 'POST'
        });

        showToast(`Deployment gestartet! ID: ${data.deploymentId}`, 'success');

        // Poll for status
        pollDeploymentStatus(data.deploymentId);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Poll Deployment Status
async function pollDeploymentStatus(deploymentId) {
    const checkStatus = async () => {
        try {
            const data = await apiRequest(`/deploy/status/${deploymentId}`);

            if (data.deployment.status === 'running') {
                showToast(`Website ist online: ${data.deployment.url}`, 'success');
                loadProjects();
            } else if (data.deployment.status === 'failed') {
                showToast('Deployment fehlgeschlagen', 'error');
            } else {
                // Still pending, check again
                setTimeout(checkStatus, 2000);
            }
        } catch (error) {
            console.error('Status check failed:', error);
        }
    };

    setTimeout(checkStatus, 2000);
}

// Handle Profile Update
async function handleProfileUpdate(e) {
    e.preventDefault();

    const name = document.getElementById('settingsName').value;

    try {
        const data = await apiRequest('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify({ name })
        });

        state.user = data.user;
        updateNavigation();
        showToast('Profil aktualisiert!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Handle Password Change
async function handlePasswordChange(e) {
    e.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;

    try {
        await apiRequest('/auth/change-password', {
            method: 'POST',
            body: JSON.stringify({ currentPassword, newPassword })
        });

        document.getElementById('passwordForm').reset();
        showToast('Passwort geändert!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Toast Notifications
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Helper Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatStatus(status) {
    const statusMap = {
        'draft': 'Entwurf',
        'planned': 'Geplant',
        'generating': 'Wird generiert',
        'generated': 'Generiert',
        'deployed': 'Deployed'
    };
    return statusMap[status] || status;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function getFileType(filePath) {
    const ext = filePath.split('.').pop().toLowerCase();
    const typeMap = {
        'html': 'html',
        'css': 'css',
        'js': 'javascript',
        'jsx': 'jsx',
        'json': 'json'
    };
    return typeMap[ext] || 'file';
}

function getFileIcon(type) {
    const iconMap = {
        'html': '📄',
        'css': '🎨',
        'javascript': '⚡',
        'jsx': '⚛️',
        'json': '📋',
        'file': '📁'
    };
    return iconMap[type] || '📄';
}
