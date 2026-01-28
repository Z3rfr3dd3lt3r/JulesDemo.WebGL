/**
 * AI Generator Service
 *
 * Dieser Service generiert Website-Pläne und Code basierend auf Benutzer-Prompts.
 * Aktuell verwendet er Template-basierte Generierung.
 * Für echte KI-Integration: OpenAI API, Anthropic Claude, oder lokale LLMs einbinden.
 */

// Website-Plan generieren
async function generateWebsitePlan(prompt, technology = 'html') {
  // Prompt analysieren
  const analysis = analyzePrompt(prompt);

  const plan = {
    title: analysis.title || 'Meine Website',
    description: analysis.description || prompt,
    technology: technology,
    pages: analysis.pages || ['index'],
    features: analysis.features || [],
    style: {
      primaryColor: analysis.colors?.primary || '#3b82f6',
      secondaryColor: analysis.colors?.secondary || '#1e40af',
      fontFamily: analysis.font || 'Inter, system-ui, sans-serif',
      theme: analysis.theme || 'modern'
    },
    structure: {
      hasNavigation: true,
      hasFooter: true,
      hasHero: analysis.features.includes('hero') || true,
      sections: analysis.sections || ['hero', 'features', 'about', 'contact']
    },
    content: {
      heroTitle: analysis.title || 'Willkommen',
      heroSubtitle: analysis.subtitle || 'Ihre professionelle Website',
      ctaText: 'Mehr erfahren',
      ctaLink: '#features'
    }
  };

  return plan;
}

// Prompt analysieren und Komponenten extrahieren
function analyzePrompt(prompt) {
  const lowerPrompt = prompt.toLowerCase();

  // Titel extrahieren
  let title = 'Meine Website';
  const titleMatches = prompt.match(/(?:für|for|website|seite|page)\s+["']?([^"'\n,]+)["']?/i);
  if (titleMatches) {
    title = titleMatches[1].trim();
  }

  // Features erkennen
  const features = [];
  const featureKeywords = {
    'kontakt': 'contact',
    'contact': 'contact',
    'formular': 'contact',
    'form': 'contact',
    'galerie': 'gallery',
    'gallery': 'gallery',
    'bilder': 'gallery',
    'images': 'gallery',
    'blog': 'blog',
    'artikel': 'blog',
    'shop': 'shop',
    'kaufen': 'shop',
    'produkt': 'shop',
    'product': 'shop',
    'portfolio': 'portfolio',
    'projekte': 'portfolio',
    'projects': 'portfolio',
    'team': 'team',
    'mitarbeiter': 'team',
    'preise': 'pricing',
    'pricing': 'pricing',
    'testimonial': 'testimonials',
    'bewertung': 'testimonials',
    'review': 'testimonials',
    'faq': 'faq',
    'fragen': 'faq',
  };

  for (const [keyword, feature] of Object.entries(featureKeywords)) {
    if (lowerPrompt.includes(keyword) && !features.includes(feature)) {
      features.push(feature);
    }
  }

  // Sektionen basierend auf Features
  const sections = ['hero'];
  if (features.includes('portfolio')) sections.push('portfolio');
  if (features.includes('gallery')) sections.push('gallery');
  sections.push('features');
  if (features.includes('team')) sections.push('team');
  if (features.includes('pricing')) sections.push('pricing');
  if (features.includes('testimonials')) sections.push('testimonials');
  if (features.includes('faq')) sections.push('faq');
  sections.push('about');
  if (features.includes('contact')) sections.push('contact');

  // Seiten
  const pages = ['index'];
  if (features.includes('blog')) pages.push('blog');
  if (features.includes('shop')) pages.push('shop');
  if (features.includes('contact')) pages.push('contact');

  // Theme erkennen
  let theme = 'modern';
  if (lowerPrompt.includes('minimal')) theme = 'minimal';
  if (lowerPrompt.includes('corporate')) theme = 'corporate';
  if (lowerPrompt.includes('kreativ') || lowerPrompt.includes('creative')) theme = 'creative';
  if (lowerPrompt.includes('dark') || lowerPrompt.includes('dunkel')) theme = 'dark';

  // Farben erkennen
  const colors = { primary: '#3b82f6', secondary: '#1e40af' };
  if (lowerPrompt.includes('grün') || lowerPrompt.includes('green')) {
    colors.primary = '#10b981';
    colors.secondary = '#059669';
  }
  if (lowerPrompt.includes('rot') || lowerPrompt.includes('red')) {
    colors.primary = '#ef4444';
    colors.secondary = '#dc2626';
  }
  if (lowerPrompt.includes('lila') || lowerPrompt.includes('purple')) {
    colors.primary = '#8b5cf6';
    colors.secondary = '#7c3aed';
  }

  return {
    title,
    description: prompt,
    features,
    sections,
    pages,
    theme,
    colors,
    subtitle: `Professionelle ${title} Website`
  };
}

// Code generieren basierend auf Plan
async function generateCode(plan, technology = 'html', singleFile = false) {
  const files = [];

  if (technology === 'html') {
    // HTML/CSS/JS generieren
    files.push({
      path: 'index.html',
      type: 'html',
      content: generateHTML(plan)
    });

    files.push({
      path: 'css/style.css',
      type: 'css',
      content: generateCSS(plan)
    });

    files.push({
      path: 'js/main.js',
      type: 'javascript',
      content: generateJS(plan)
    });

    // Zusätzliche Seiten
    for (const page of plan.pages) {
      if (page !== 'index') {
        files.push({
          path: `${page}.html`,
          type: 'html',
          content: generatePageHTML(plan, page)
        });
      }
    }
  } else if (technology === 'react') {
    // React-Komponenten generieren (für spätere Erweiterung)
    files.push(...generateReactFiles(plan));
  }

  return files;
}

// HTML generieren
function generateHTML(plan) {
  const sections = plan.structure.sections.map(s => generateSection(s, plan)).join('\n');

  return `<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="${plan.description}">
    <title>${plan.title}</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
</head>
<body>
    <!-- Navigation -->
    <nav class="navbar">
        <div class="container">
            <a href="/" class="logo">${plan.title}</a>
            <button class="mobile-menu-btn" aria-label="Menü">
                <span></span>
                <span></span>
                <span></span>
            </button>
            <ul class="nav-links">
                ${plan.structure.sections.map(s => `<li><a href="#${s}">${capitalizeFirst(s)}</a></li>`).join('\n                ')}
            </ul>
        </div>
    </nav>

    <!-- Main Content -->
    <main>
${sections}
    </main>

    <!-- Footer -->
    <footer class="footer">
        <div class="container">
            <div class="footer-content">
                <div class="footer-brand">
                    <h3>${plan.title}</h3>
                    <p>${plan.description.substring(0, 100)}...</p>
                </div>
                <div class="footer-links">
                    <h4>Links</h4>
                    <ul>
                        ${plan.structure.sections.slice(0, 4).map(s => `<li><a href="#${s}">${capitalizeFirst(s)}</a></li>`).join('\n                        ')}
                    </ul>
                </div>
                <div class="footer-contact">
                    <h4>Kontakt</h4>
                    <p>info@${plan.title.toLowerCase().replace(/\s+/g, '')}.de</p>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; ${new Date().getFullYear()} ${plan.title}. Alle Rechte vorbehalten.</p>
            </div>
        </div>
    </footer>

    <script src="js/main.js"></script>
</body>
</html>`;
}

// Sektion generieren
function generateSection(sectionType, plan) {
  const sections = {
    hero: `
        <!-- Hero Section -->
        <section id="hero" class="hero">
            <div class="container">
                <div class="hero-content">
                    <h1>${plan.content.heroTitle}</h1>
                    <p>${plan.content.heroSubtitle}</p>
                    <a href="${plan.content.ctaLink}" class="btn btn-primary">${plan.content.ctaText}</a>
                </div>
            </div>
        </section>`,

    features: `
        <!-- Features Section -->
        <section id="features" class="features">
            <div class="container">
                <h2 class="section-title">Unsere Features</h2>
                <div class="features-grid">
                    <div class="feature-card">
                        <div class="feature-icon">⚡</div>
                        <h3>Schnell</h3>
                        <p>Blitzschnelle Ladezeiten für beste Benutzererfahrung.</p>
                    </div>
                    <div class="feature-card">
                        <div class="feature-icon">🎨</div>
                        <h3>Modern</h3>
                        <p>Zeitgemäßes Design, das beeindruckt.</p>
                    </div>
                    <div class="feature-card">
                        <div class="feature-icon">📱</div>
                        <h3>Responsiv</h3>
                        <p>Perfekt auf allen Geräten.</p>
                    </div>
                </div>
            </div>
        </section>`,

    about: `
        <!-- About Section -->
        <section id="about" class="about">
            <div class="container">
                <div class="about-content">
                    <div class="about-text">
                        <h2 class="section-title">Über uns</h2>
                        <p>Wir sind leidenschaftlich daran interessiert, außergewöhnliche digitale Erlebnisse zu schaffen. Mit jahrelanger Erfahrung und einem Auge fürs Detail liefern wir Ergebnisse, die überzeugen.</p>
                        <p>Unser Team kombiniert Kreativität mit technischer Expertise, um Ihre Vision zum Leben zu erwecken.</p>
                    </div>
                    <div class="about-image">
                        <div class="image-placeholder"></div>
                    </div>
                </div>
            </div>
        </section>`,

    contact: `
        <!-- Contact Section -->
        <section id="contact" class="contact">
            <div class="container">
                <h2 class="section-title">Kontakt</h2>
                <div class="contact-content">
                    <form class="contact-form" id="contactForm">
                        <div class="form-group">
                            <label for="name">Name</label>
                            <input type="text" id="name" name="name" required>
                        </div>
                        <div class="form-group">
                            <label for="email">E-Mail</label>
                            <input type="email" id="email" name="email" required>
                        </div>
                        <div class="form-group">
                            <label for="message">Nachricht</label>
                            <textarea id="message" name="message" rows="5" required></textarea>
                        </div>
                        <button type="submit" class="btn btn-primary">Nachricht senden</button>
                    </form>
                    <div class="contact-info">
                        <h3>Direkter Kontakt</h3>
                        <p>📧 info@example.de</p>
                        <p>📞 +49 123 456789</p>
                        <p>📍 Musterstraße 1, 12345 Stadt</p>
                    </div>
                </div>
            </div>
        </section>`,

    portfolio: `
        <!-- Portfolio Section -->
        <section id="portfolio" class="portfolio">
            <div class="container">
                <h2 class="section-title">Portfolio</h2>
                <div class="portfolio-grid">
                    <div class="portfolio-item">
                        <div class="portfolio-image"></div>
                        <div class="portfolio-overlay">
                            <h3>Projekt 1</h3>
                            <p>Beschreibung des Projekts</p>
                        </div>
                    </div>
                    <div class="portfolio-item">
                        <div class="portfolio-image"></div>
                        <div class="portfolio-overlay">
                            <h3>Projekt 2</h3>
                            <p>Beschreibung des Projekts</p>
                        </div>
                    </div>
                    <div class="portfolio-item">
                        <div class="portfolio-image"></div>
                        <div class="portfolio-overlay">
                            <h3>Projekt 3</h3>
                            <p>Beschreibung des Projekts</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>`,

    pricing: `
        <!-- Pricing Section -->
        <section id="pricing" class="pricing">
            <div class="container">
                <h2 class="section-title">Preise</h2>
                <div class="pricing-grid">
                    <div class="pricing-card">
                        <h3>Starter</h3>
                        <div class="price">€29<span>/Monat</span></div>
                        <ul>
                            <li>✓ Feature 1</li>
                            <li>✓ Feature 2</li>
                            <li>✓ Feature 3</li>
                        </ul>
                        <a href="#contact" class="btn btn-outline">Auswählen</a>
                    </div>
                    <div class="pricing-card featured">
                        <h3>Professional</h3>
                        <div class="price">€79<span>/Monat</span></div>
                        <ul>
                            <li>✓ Alle Starter Features</li>
                            <li>✓ Feature 4</li>
                            <li>✓ Feature 5</li>
                            <li>✓ Feature 6</li>
                        </ul>
                        <a href="#contact" class="btn btn-primary">Auswählen</a>
                    </div>
                    <div class="pricing-card">
                        <h3>Enterprise</h3>
                        <div class="price">€199<span>/Monat</span></div>
                        <ul>
                            <li>✓ Alle Pro Features</li>
                            <li>✓ Feature 7</li>
                            <li>✓ Feature 8</li>
                            <li>✓ Prioritäts-Support</li>
                        </ul>
                        <a href="#contact" class="btn btn-outline">Auswählen</a>
                    </div>
                </div>
            </div>
        </section>`,

    team: `
        <!-- Team Section -->
        <section id="team" class="team">
            <div class="container">
                <h2 class="section-title">Unser Team</h2>
                <div class="team-grid">
                    <div class="team-member">
                        <div class="member-image"></div>
                        <h3>Max Mustermann</h3>
                        <p>CEO & Gründer</p>
                    </div>
                    <div class="team-member">
                        <div class="member-image"></div>
                        <h3>Anna Schmidt</h3>
                        <p>Designerin</p>
                    </div>
                    <div class="team-member">
                        <div class="member-image"></div>
                        <h3>Tom Weber</h3>
                        <p>Entwickler</p>
                    </div>
                </div>
            </div>
        </section>`,

    testimonials: `
        <!-- Testimonials Section -->
        <section id="testimonials" class="testimonials">
            <div class="container">
                <h2 class="section-title">Was unsere Kunden sagen</h2>
                <div class="testimonials-grid">
                    <div class="testimonial-card">
                        <p>"Fantastische Arbeit! Das Ergebnis hat unsere Erwartungen übertroffen."</p>
                        <div class="testimonial-author">
                            <strong>Maria L.</strong>
                            <span>Geschäftsführerin</span>
                        </div>
                    </div>
                    <div class="testimonial-card">
                        <p>"Professionell, schnell und kreativ. Sehr zu empfehlen!"</p>
                        <div class="testimonial-author">
                            <strong>Peter K.</strong>
                            <span>Unternehmer</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>`,

    faq: `
        <!-- FAQ Section -->
        <section id="faq" class="faq">
            <div class="container">
                <h2 class="section-title">Häufige Fragen</h2>
                <div class="faq-list">
                    <div class="faq-item">
                        <button class="faq-question">
                            Was kostet eine Website?
                            <span class="faq-icon">+</span>
                        </button>
                        <div class="faq-answer">
                            <p>Die Kosten variieren je nach Umfang und Anforderungen. Kontaktieren Sie uns für ein individuelles Angebot.</p>
                        </div>
                    </div>
                    <div class="faq-item">
                        <button class="faq-question">
                            Wie lange dauert die Entwicklung?
                            <span class="faq-icon">+</span>
                        </button>
                        <div class="faq-answer">
                            <p>Je nach Komplexität zwischen 2-8 Wochen. Wir halten Sie stets über den Fortschritt informiert.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>`,

    gallery: `
        <!-- Gallery Section -->
        <section id="gallery" class="gallery">
            <div class="container">
                <h2 class="section-title">Galerie</h2>
                <div class="gallery-grid">
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                </div>
            </div>
        </section>`
  };

  return sections[sectionType] || '';
}

// CSS generieren
function generateCSS(plan) {
  const { primaryColor, secondaryColor, fontFamily } = plan.style;

  return `/* AI Website Builder - Generated Styles */
:root {
    --primary: ${primaryColor};
    --primary-dark: ${secondaryColor};
    --text: #1f2937;
    --text-light: #6b7280;
    --bg: #ffffff;
    --bg-alt: #f9fafb;
    --border: #e5e7eb;
    --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    --radius: 8px;
    --transition: all 0.3s ease;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

html {
    scroll-behavior: smooth;
}

body {
    font-family: ${fontFamily};
    color: var(--text);
    line-height: 1.6;
    background: var(--bg);
}

.container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
}

/* Typography */
h1, h2, h3, h4, h5, h6 {
    font-weight: 700;
    line-height: 1.2;
}

h1 { font-size: 3rem; }
h2 { font-size: 2.25rem; }
h3 { font-size: 1.5rem; }

.section-title {
    text-align: center;
    margin-bottom: 3rem;
    position: relative;
}

.section-title::after {
    content: '';
    display: block;
    width: 60px;
    height: 4px;
    background: var(--primary);
    margin: 1rem auto 0;
    border-radius: 2px;
}

/* Buttons */
.btn {
    display: inline-block;
    padding: 12px 28px;
    border-radius: var(--radius);
    font-weight: 600;
    text-decoration: none;
    transition: var(--transition);
    cursor: pointer;
    border: 2px solid transparent;
}

.btn-primary {
    background: var(--primary);
    color: white;
}

.btn-primary:hover {
    background: var(--primary-dark);
    transform: translateY(-2px);
    box-shadow: var(--shadow);
}

.btn-outline {
    border-color: var(--primary);
    color: var(--primary);
    background: transparent;
}

.btn-outline:hover {
    background: var(--primary);
    color: white;
}

/* Navigation */
.navbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    box-shadow: var(--shadow);
    z-index: 1000;
    padding: 1rem 0;
}

.navbar .container {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.logo {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--primary);
    text-decoration: none;
}

.nav-links {
    display: flex;
    list-style: none;
    gap: 2rem;
}

.nav-links a {
    color: var(--text);
    text-decoration: none;
    font-weight: 500;
    transition: var(--transition);
}

.nav-links a:hover {
    color: var(--primary);
}

.mobile-menu-btn {
    display: none;
    flex-direction: column;
    gap: 5px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 5px;
}

.mobile-menu-btn span {
    display: block;
    width: 25px;
    height: 3px;
    background: var(--text);
    border-radius: 3px;
    transition: var(--transition);
}

/* Hero */
.hero {
    min-height: 100vh;
    display: flex;
    align-items: center;
    background: linear-gradient(135deg, var(--bg-alt) 0%, var(--bg) 100%);
    padding-top: 80px;
}

.hero-content {
    max-width: 700px;
}

.hero h1 {
    font-size: 3.5rem;
    margin-bottom: 1.5rem;
    background: linear-gradient(135deg, var(--primary), var(--primary-dark));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
}

.hero p {
    font-size: 1.25rem;
    color: var(--text-light);
    margin-bottom: 2rem;
}

/* Features */
.features {
    padding: 6rem 0;
    background: var(--bg);
}

.features-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 2rem;
}

.feature-card {
    padding: 2rem;
    background: var(--bg);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    text-align: center;
    transition: var(--transition);
}

.feature-card:hover {
    transform: translateY(-5px);
    box-shadow: var(--shadow-lg);
}

.feature-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
}

.feature-card h3 {
    margin-bottom: 0.5rem;
}

.feature-card p {
    color: var(--text-light);
}

/* About */
.about {
    padding: 6rem 0;
    background: var(--bg-alt);
}

.about-content {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4rem;
    align-items: center;
}

.about-text p {
    margin-bottom: 1rem;
    color: var(--text-light);
}

.about-image .image-placeholder {
    width: 100%;
    height: 400px;
    background: linear-gradient(135deg, var(--primary), var(--primary-dark));
    border-radius: var(--radius);
}

/* Contact */
.contact {
    padding: 6rem 0;
    background: var(--bg);
}

.contact-content {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4rem;
}

.contact-form {
    background: var(--bg-alt);
    padding: 2rem;
    border-radius: var(--radius);
}

.form-group {
    margin-bottom: 1.5rem;
}

.form-group label {
    display: block;
    margin-bottom: 0.5rem;
    font-weight: 500;
}

.form-group input,
.form-group textarea {
    width: 100%;
    padding: 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-family: inherit;
    font-size: 1rem;
    transition: var(--transition);
}

.form-group input:focus,
.form-group textarea:focus {
    outline: none;
    border-color: var(--primary);
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.contact-info h3 {
    margin-bottom: 1.5rem;
}

.contact-info p {
    margin-bottom: 1rem;
    color: var(--text-light);
}

/* Portfolio */
.portfolio {
    padding: 6rem 0;
    background: var(--bg-alt);
}

.portfolio-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 2rem;
}

.portfolio-item {
    position: relative;
    border-radius: var(--radius);
    overflow: hidden;
    cursor: pointer;
}

.portfolio-image {
    height: 250px;
    background: linear-gradient(135deg, var(--primary), var(--primary-dark));
}

.portfolio-overlay {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: linear-gradient(transparent, rgba(0,0,0,0.8));
    color: white;
    padding: 2rem 1rem 1rem;
    transform: translateY(100%);
    transition: var(--transition);
}

.portfolio-item:hover .portfolio-overlay {
    transform: translateY(0);
}

/* Pricing */
.pricing {
    padding: 6rem 0;
    background: var(--bg);
}

.pricing-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 2rem;
}

.pricing-card {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 2rem;
    text-align: center;
    transition: var(--transition);
}

.pricing-card.featured {
    border-color: var(--primary);
    transform: scale(1.05);
    box-shadow: var(--shadow-lg);
}

.pricing-card h3 {
    margin-bottom: 1rem;
}

.price {
    font-size: 3rem;
    font-weight: 700;
    color: var(--primary);
    margin-bottom: 1.5rem;
}

.price span {
    font-size: 1rem;
    color: var(--text-light);
}

.pricing-card ul {
    list-style: none;
    margin-bottom: 2rem;
}

.pricing-card li {
    padding: 0.5rem 0;
    color: var(--text-light);
}

/* Team */
.team {
    padding: 6rem 0;
    background: var(--bg-alt);
}

.team-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 2rem;
}

.team-member {
    text-align: center;
}

.member-image {
    width: 150px;
    height: 150px;
    background: linear-gradient(135deg, var(--primary), var(--primary-dark));
    border-radius: 50%;
    margin: 0 auto 1rem;
}

.team-member h3 {
    margin-bottom: 0.25rem;
}

.team-member p {
    color: var(--text-light);
}

/* Testimonials */
.testimonials {
    padding: 6rem 0;
    background: var(--bg);
}

.testimonials-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 2rem;
}

.testimonial-card {
    background: var(--bg-alt);
    padding: 2rem;
    border-radius: var(--radius);
    border-left: 4px solid var(--primary);
}

.testimonial-card p {
    font-style: italic;
    margin-bottom: 1rem;
    color: var(--text);
}

.testimonial-author strong {
    display: block;
}

.testimonial-author span {
    color: var(--text-light);
    font-size: 0.875rem;
}

/* FAQ */
.faq {
    padding: 6rem 0;
    background: var(--bg-alt);
}

.faq-list {
    max-width: 700px;
    margin: 0 auto;
}

.faq-item {
    margin-bottom: 1rem;
}

.faq-question {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 1.5rem;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    transition: var(--transition);
}

.faq-question:hover {
    border-color: var(--primary);
}

.faq-answer {
    max-height: 0;
    overflow: hidden;
    transition: var(--transition);
}

.faq-item.active .faq-answer {
    max-height: 200px;
    padding: 1rem 1.5rem;
}

.faq-item.active .faq-icon {
    transform: rotate(45deg);
}

/* Gallery */
.gallery {
    padding: 6rem 0;
    background: var(--bg);
}

.gallery-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
}

.gallery-item {
    border-radius: var(--radius);
    overflow: hidden;
}

.gallery-image {
    height: 200px;
    background: linear-gradient(135deg, var(--primary), var(--primary-dark));
    transition: var(--transition);
}

.gallery-item:hover .gallery-image {
    transform: scale(1.05);
}

/* Footer */
.footer {
    background: var(--text);
    color: white;
    padding: 4rem 0 2rem;
}

.footer-content {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr;
    gap: 4rem;
    margin-bottom: 3rem;
}

.footer-brand p {
    color: rgba(255,255,255,0.7);
    margin-top: 1rem;
}

.footer h4 {
    margin-bottom: 1rem;
}

.footer-links ul {
    list-style: none;
}

.footer-links a {
    color: rgba(255,255,255,0.7);
    text-decoration: none;
    transition: var(--transition);
}

.footer-links a:hover {
    color: white;
}

.footer-contact p {
    color: rgba(255,255,255,0.7);
}

.footer-bottom {
    border-top: 1px solid rgba(255,255,255,0.1);
    padding-top: 2rem;
    text-align: center;
    color: rgba(255,255,255,0.5);
}

/* Responsive */
@media (max-width: 768px) {
    h1 { font-size: 2.25rem; }
    h2 { font-size: 1.75rem; }

    .hero h1 {
        font-size: 2.5rem;
    }

    .mobile-menu-btn {
        display: flex;
    }

    .nav-links {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        flex-direction: column;
        background: white;
        padding: 1rem;
        gap: 0;
        display: none;
        box-shadow: var(--shadow);
    }

    .nav-links.active {
        display: flex;
    }

    .nav-links li {
        padding: 0.75rem 0;
        border-bottom: 1px solid var(--border);
    }

    .about-content,
    .contact-content,
    .footer-content {
        grid-template-columns: 1fr;
        gap: 2rem;
    }

    .pricing-card.featured {
        transform: none;
    }
}
`;
}

// JavaScript generieren
function generateJS(plan) {
  return `// AI Website Builder - Generated JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Mobile Navigation
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', function() {
            navLinks.classList.toggle('active');
            this.classList.toggle('active');
        });
    }

    // Smooth Scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                // Close mobile menu if open
                navLinks.classList.remove('active');
            }
        });
    });

    // FAQ Accordion
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        if (question) {
            question.addEventListener('click', () => {
                const isActive = item.classList.contains('active');
                // Close all
                faqItems.forEach(i => i.classList.remove('active'));
                // Open clicked if it wasn't active
                if (!isActive) {
                    item.classList.add('active');
                }
            });
        }
    });

    // Contact Form
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const formData = new FormData(this);
            const data = Object.fromEntries(formData);

            // Here you would typically send the data to your server
            console.log('Form submitted:', data);

            // Show success message
            alert('Vielen Dank für Ihre Nachricht! Wir melden uns bald bei Ihnen.');
            this.reset();
        });
    }

    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    let lastScroll = 0;

    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;

        if (currentScroll > 100) {
            navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.boxShadow = 'none';
        }

        lastScroll = currentScroll;
    });

    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe sections
    document.querySelectorAll('section').forEach(section => {
        observer.observe(section);
    });
});

// Utility: Add animation class
document.head.insertAdjacentHTML('beforeend', \`
<style>
section {
    opacity: 0;
    transform: translateY(20px);
    transition: opacity 0.6s ease, transform 0.6s ease;
}
section.animate-in {
    opacity: 1;
    transform: translateY(0);
}
</style>
\`);
`;
}

// Zusätzliche Seite generieren
function generatePageHTML(plan, pageName) {
  return `<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${capitalizeFirst(pageName)} - ${plan.title}</title>
    <link rel="stylesheet" href="css/style.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
</head>
<body>
    <nav class="navbar">
        <div class="container">
            <a href="/" class="logo">${plan.title}</a>
            <ul class="nav-links">
                <li><a href="/">Home</a></li>
                <li><a href="/${pageName}.html" class="active">${capitalizeFirst(pageName)}</a></li>
            </ul>
        </div>
    </nav>

    <main style="padding-top: 100px;">
        <section class="hero" style="min-height: 50vh;">
            <div class="container">
                <h1>${capitalizeFirst(pageName)}</h1>
                <p>Inhalt für ${pageName} wird hier angezeigt.</p>
            </div>
        </section>
    </main>

    <footer class="footer">
        <div class="container">
            <div class="footer-bottom">
                <p>&copy; ${new Date().getFullYear()} ${plan.title}. Alle Rechte vorbehalten.</p>
            </div>
        </div>
    </footer>

    <script src="js/main.js"></script>
</body>
</html>`;
}

// React-Dateien generieren (Placeholder für spätere Erweiterung)
function generateReactFiles(plan) {
  return [
    {
      path: 'src/App.jsx',
      type: 'jsx',
      content: `import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import Footer from './components/Footer';
import './App.css';

function App() {
  return (
    <div className="App">
      <Navbar title="${plan.title}" />
      <Hero
        title="${plan.content.heroTitle}"
        subtitle="${plan.content.heroSubtitle}"
      />
      <Features />
      <Footer title="${plan.title}" />
    </div>
  );
}

export default App;`
    },
    {
      path: 'package.json',
      type: 'json',
      content: JSON.stringify({
        name: plan.title.toLowerCase().replace(/\s+/g, '-'),
        version: '1.0.0',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          preview: 'vite preview'
        },
        dependencies: {
          react: '^18.2.0',
          'react-dom': '^18.2.0'
        },
        devDependencies: {
          vite: '^5.0.0',
          '@vitejs/plugin-react': '^4.2.0'
        }
      }, null, 2)
    }
  ];
}

// Helper
function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

module.exports = {
  generateWebsitePlan,
  generateCode
};
