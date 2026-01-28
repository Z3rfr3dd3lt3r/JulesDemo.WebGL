/**
 * AI Generator Service - Mit echterKI-Integration
 *
 * Unterstützt:
 * - Anthropic Claude API (bevorzugt)
 * - OpenAI GPT API
 * - Template-Fallback wenn keine API verfügbar
 */

// API Konfiguration aus Environment
const AI_PROVIDER = process.env.AI_PROVIDER || 'template'; // 'anthropic', 'openai', 'template'
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Claude Modelle
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514';
// OpenAI Modelle
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o';

/**
 * Website-Plan generieren mit KI
 */
async function generateWebsitePlan(prompt, technology = 'html') {
  console.log(`[AI Generator] Provider: ${AI_PROVIDER}, Technology: ${technology}`);

  try {
    let plan;

    switch (AI_PROVIDER) {
      case 'anthropic':
        plan = await generatePlanWithClaude(prompt, technology);
        break;
      case 'openai':
        plan = await generatePlanWithOpenAI(prompt, technology);
        break;
      default:
        plan = generatePlanFromTemplate(prompt, technology);
    }

    return plan;
  } catch (error) {
    console.error('[AI Generator] Fehler bei KI-Generierung, nutze Template-Fallback:', error.message);
    return generatePlanFromTemplate(prompt, technology);
  }
}

/**
 * Plan mit Claude (Anthropic) generieren
 */
async function generatePlanWithClaude(prompt, technology) {
  if (!ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY nicht konfiguriert');
  }

  const systemPrompt = getSystemPromptForPlan(technology);

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Erstelle einen Website-Plan für folgende Beschreibung:\n\n${prompt}\n\nAntworte NUR mit einem validen JSON-Objekt.`
        }
      ]
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Anthropic API Fehler: ${error.error?.message || response.statusText}`);
  }

  const data = await response.json();
  const content = data.content[0].text;

  // JSON aus Antwort extrahieren
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Keine valide JSON-Antwort von Claude');
  }

  const plan = JSON.parse(jsonMatch[0]);
  return validateAndEnhancePlan(plan, technology);
}

/**
 * Plan mit OpenAI generieren
 */
async function generatePlanWithOpenAI(prompt, technology) {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY nicht konfiguriert');
  }

  const systemPrompt = getSystemPromptForPlan(technology);

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Erstelle einen Website-Plan für folgende Beschreibung:\n\n${prompt}\n\nAntworte NUR mit einem validen JSON-Objekt.`
        }
      ],
      temperature: 0.7,
      max_tokens: 4096,
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`OpenAI API Fehler: ${error.error?.message || response.statusText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;

  const plan = JSON.parse(content);
  return validateAndEnhancePlan(plan, technology);
}

/**
 * System-Prompt für Plan-Generierung
 */
function getSystemPromptForPlan(technology) {
  return `Du bist ein erfahrener Webdesigner und -entwickler. Deine Aufgabe ist es, basierend auf einer Beschreibung einen detaillierten Website-Plan zu erstellen.

Antworte AUSSCHLIESSLICH mit einem JSON-Objekt im folgenden Format:

{
  "title": "Name der Website",
  "description": "Kurze Beschreibung der Website",
  "technology": "${technology}",
  "pages": ["index", "about", "contact"],
  "features": ["contact-form", "gallery", "testimonials"],
  "style": {
    "primaryColor": "#3b82f6",
    "secondaryColor": "#1e40af",
    "fontFamily": "Inter, system-ui, sans-serif",
    "theme": "modern"
  },
  "structure": {
    "hasNavigation": true,
    "hasFooter": true,
    "hasHero": true,
    "sections": ["hero", "features", "about", "contact"]
  },
  "content": {
    "heroTitle": "Hauptüberschrift",
    "heroSubtitle": "Untertitel der Seite",
    "ctaText": "Call-to-Action Text",
    "ctaLink": "#contact",
    "aboutText": "Text für About-Sektion",
    "featuresList": [
      {"title": "Feature 1", "description": "Beschreibung", "icon": "⚡"},
      {"title": "Feature 2", "description": "Beschreibung", "icon": "🎨"},
      {"title": "Feature 3", "description": "Beschreibung", "icon": "📱"}
    ]
  },
  "seo": {
    "metaDescription": "SEO-Beschreibung",
    "keywords": ["keyword1", "keyword2"]
  }
}

Wichtige Regeln:
- Wähle passende Farben basierend auf der Branche/Thema
- Erstelle überzeugende, deutsche Texte
- Schlage relevante Sektionen vor
- Berücksichtige moderne UI/UX-Best-Practices
- Antworte NUR mit JSON, keine zusätzliche Erklärung`;
}

/**
 * Plan validieren und erweitern
 */
function validateAndEnhancePlan(plan, technology) {
  // Pflichtfelder sicherstellen
  const enhancedPlan = {
    title: plan.title || 'Meine Website',
    description: plan.description || '',
    technology: technology,
    pages: plan.pages || ['index'],
    features: plan.features || [],
    style: {
      primaryColor: plan.style?.primaryColor || '#3b82f6',
      secondaryColor: plan.style?.secondaryColor || '#1e40af',
      fontFamily: plan.style?.fontFamily || 'Inter, system-ui, sans-serif',
      theme: plan.style?.theme || 'modern'
    },
    structure: {
      hasNavigation: plan.structure?.hasNavigation !== false,
      hasFooter: plan.structure?.hasFooter !== false,
      hasHero: plan.structure?.hasHero !== false,
      sections: plan.structure?.sections || ['hero', 'features', 'about', 'contact']
    },
    content: {
      heroTitle: plan.content?.heroTitle || plan.title || 'Willkommen',
      heroSubtitle: plan.content?.heroSubtitle || plan.description || '',
      ctaText: plan.content?.ctaText || 'Mehr erfahren',
      ctaLink: plan.content?.ctaLink || '#contact',
      aboutText: plan.content?.aboutText || '',
      featuresList: plan.content?.featuresList || []
    },
    seo: {
      metaDescription: plan.seo?.metaDescription || plan.description || '',
      keywords: plan.seo?.keywords || []
    }
  };

  return enhancedPlan;
}

/**
 * Code mit KI generieren
 */
async function generateCode(plan, technology = 'html') {
  console.log(`[AI Generator] Code-Generierung für: ${plan.title}`);

  try {
    let files;

    switch (AI_PROVIDER) {
      case 'anthropic':
        files = await generateCodeWithClaude(plan, technology);
        break;
      case 'openai':
        files = await generateCodeWithOpenAI(plan, technology);
        break;
      default:
        files = generateCodeFromTemplate(plan, technology);
    }

    return files;
  } catch (error) {
    console.error('[AI Generator] Fehler bei Code-Generierung, nutze Template:', error.message);
    return generateCodeFromTemplate(plan, technology);
  }
}

/**
 * Code mit Claude generieren
 */
async function generateCodeWithClaude(plan, technology) {
  if (!ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY nicht konfiguriert');
  }

  const files = [];

  // HTML generieren
  const htmlResponse = await callClaudeForCode(
    `Generiere eine vollständige, moderne index.html Datei für folgende Website:

Website-Plan:
${JSON.stringify(plan, null, 2)}

Anforderungen:
- Vollständig responsive HTML5
- Semantisches Markup
- Alle Sektionen aus dem Plan einbauen: ${plan.structure.sections.join(', ')}
- Deutsche Texte verwenden
- Inline keine Styles (separate CSS-Datei wird verlinkt)
- Google Fonts einbinden für: ${plan.style.fontFamily}
- CSS-Datei: css/style.css
- JS-Datei: js/main.js

Antworte NUR mit dem HTML-Code, keine Erklärungen.`,
    'html'
  );
  files.push({ path: 'index.html', type: 'html', content: htmlResponse });

  // CSS generieren
  const cssResponse = await callClaudeForCode(
    `Generiere eine vollständige, moderne CSS-Datei für folgende Website:

Website-Plan:
${JSON.stringify(plan, null, 2)}

Anforderungen:
- CSS Custom Properties verwenden
- Primärfarbe: ${plan.style.primaryColor}
- Sekundärfarbe: ${plan.style.secondaryColor}
- Schriftfamilie: ${plan.style.fontFamily}
- Theme: ${plan.style.theme}
- Vollständig responsive (Mobile-First)
- Moderne Animationen und Hover-Effekte
- Styles für alle Sektionen: ${plan.structure.sections.join(', ')}
- Navigation, Footer, Buttons, Forms, Cards

Antworte NUR mit dem CSS-Code, keine Erklärungen.`,
    'css'
  );
  files.push({ path: 'css/style.css', type: 'css', content: cssResponse });

  // JavaScript generieren
  const jsResponse = await callClaudeForCode(
    `Generiere modernes JavaScript für folgende Website:

Website-Plan:
${JSON.stringify(plan, null, 2)}

Anforderungen:
- Vanilla JavaScript (kein Framework)
- Mobile Navigation Toggle
- Smooth Scroll für Anchor-Links
- Form-Validierung falls Kontaktformular vorhanden
- Scroll-Animationen (Intersection Observer)
- FAQ Accordion falls vorhanden
- Navbar-Effekte beim Scrollen

Antworte NUR mit dem JavaScript-Code, keine Erklärungen.`,
    'javascript'
  );
  files.push({ path: 'js/main.js', type: 'javascript', content: jsResponse });

  return files;
}

/**
 * Claude API für Code aufrufen
 */
async function callClaudeForCode(prompt, language) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 8192,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Anthropic API Fehler: ${error.error?.message || response.statusText}`);
  }

  const data = await response.json();
  let content = data.content[0].text;

  // Code aus Markdown-Blöcken extrahieren falls vorhanden
  const codeBlockMatch = content.match(new RegExp(`\`\`\`(?:${language})?\\s*([\\s\\S]*?)\`\`\``, 'i'));
  if (codeBlockMatch) {
    content = codeBlockMatch[1].trim();
  }

  return content;
}

/**
 * Code mit OpenAI generieren
 */
async function generateCodeWithOpenAI(plan, technology) {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY nicht konfiguriert');
  }

  const files = [];

  // HTML generieren
  const htmlResponse = await callOpenAIForCode(
    `Generiere eine vollständige, moderne index.html Datei für folgende Website:

Website-Plan:
${JSON.stringify(plan, null, 2)}

Anforderungen:
- Vollständig responsive HTML5
- Semantisches Markup
- Alle Sektionen: ${plan.structure.sections.join(', ')}
- Deutsche Texte
- CSS-Datei: css/style.css
- JS-Datei: js/main.js

Antworte NUR mit HTML-Code.`
  );
  files.push({ path: 'index.html', type: 'html', content: htmlResponse });

  // CSS generieren
  const cssResponse = await callOpenAIForCode(
    `Generiere eine vollständige CSS-Datei für folgende Website:

Primärfarbe: ${plan.style.primaryColor}
Sekundärfarbe: ${plan.style.secondaryColor}
Schriftfamilie: ${plan.style.fontFamily}
Theme: ${plan.style.theme}
Sektionen: ${plan.structure.sections.join(', ')}

Anforderungen:
- CSS Custom Properties
- Mobile-First responsive
- Moderne Animationen

Antworte NUR mit CSS-Code.`
  );
  files.push({ path: 'css/style.css', type: 'css', content: cssResponse });

  // JavaScript generieren
  const jsResponse = await callOpenAIForCode(
    `Generiere modernes Vanilla JavaScript für eine Website mit:
- Mobile Navigation
- Smooth Scroll
- Form-Validierung
- Scroll-Animationen
- FAQ Accordion

Antworte NUR mit JavaScript-Code.`
  );
  files.push({ path: 'js/main.js', type: 'javascript', content: jsResponse });

  return files;
}

/**
 * OpenAI API für Code aufrufen
 */
async function callOpenAIForCode(prompt) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages: [
        {
          role: 'system',
          content: 'Du bist ein erfahrener Webentwickler. Antworte NUR mit Code, keine Erklärungen oder Markdown-Formatierung.'
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 8192
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`OpenAI API Fehler: ${error.error?.message || response.statusText}`);
  }

  const data = await response.json();
  let content = data.choices[0].message.content;

  // Code aus Markdown-Blöcken extrahieren
  const codeBlockMatch = content.match(/```\w*\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    content = codeBlockMatch[1].trim();
  }

  return content;
}

// =====================================================
// TEMPLATE-FALLBACK FUNKTIONEN
// =====================================================

/**
 * Plan aus Template generieren (Fallback)
 */
function generatePlanFromTemplate(prompt, technology) {
  const analysis = analyzePrompt(prompt);

  return {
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
      hasHero: true,
      sections: analysis.sections || ['hero', 'features', 'about', 'contact']
    },
    content: {
      heroTitle: analysis.title || 'Willkommen',
      heroSubtitle: analysis.subtitle || 'Ihre professionelle Website',
      ctaText: 'Mehr erfahren',
      ctaLink: '#features',
      aboutText: '',
      featuresList: []
    },
    seo: {
      metaDescription: prompt.substring(0, 160),
      keywords: []
    }
  };
}

/**
 * Prompt analysieren
 */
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
    'kontakt': 'contact', 'contact': 'contact', 'formular': 'contact',
    'galerie': 'gallery', 'gallery': 'gallery', 'bilder': 'gallery',
    'blog': 'blog', 'artikel': 'blog',
    'shop': 'shop', 'kaufen': 'shop', 'produkt': 'shop',
    'portfolio': 'portfolio', 'projekte': 'portfolio',
    'team': 'team', 'mitarbeiter': 'team',
    'preise': 'pricing', 'pricing': 'pricing',
    'testimonial': 'testimonials', 'bewertung': 'testimonials',
    'faq': 'faq', 'fragen': 'faq'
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

  // Theme
  let theme = 'modern';
  if (lowerPrompt.includes('minimal')) theme = 'minimal';
  if (lowerPrompt.includes('corporate')) theme = 'corporate';
  if (lowerPrompt.includes('kreativ') || lowerPrompt.includes('creative')) theme = 'creative';
  if (lowerPrompt.includes('dark') || lowerPrompt.includes('dunkel')) theme = 'dark';

  // Farben
  const colors = { primary: '#3b82f6', secondary: '#1e40af' };
  if (lowerPrompt.includes('grün') || lowerPrompt.includes('green')) {
    colors.primary = '#10b981'; colors.secondary = '#059669';
  }
  if (lowerPrompt.includes('rot') || lowerPrompt.includes('red')) {
    colors.primary = '#ef4444'; colors.secondary = '#dc2626';
  }
  if (lowerPrompt.includes('lila') || lowerPrompt.includes('purple')) {
    colors.primary = '#8b5cf6'; colors.secondary = '#7c3aed';
  }
  if (lowerPrompt.includes('orange')) {
    colors.primary = '#f97316'; colors.secondary = '#ea580c';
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

/**
 * Code aus Template generieren (Fallback)
 */
function generateCodeFromTemplate(plan, technology) {
  const files = [];

  if (technology === 'html') {
    files.push({
      path: 'index.html',
      type: 'html',
      content: generateTemplateHTML(plan)
    });

    files.push({
      path: 'css/style.css',
      type: 'css',
      content: generateTemplateCSS(plan)
    });

    files.push({
      path: 'js/main.js',
      type: 'javascript',
      content: generateTemplateJS(plan)
    });
  } else if (technology === 'react') {
    files.push(...generateReactFiles(plan));
  }

  return files;
}

// Template HTML Generator
function generateTemplateHTML(plan) {
  const sections = plan.structure.sections.map(s => generateSection(s, plan)).join('\n');

  return `<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="${plan.seo?.metaDescription || plan.description}">
    <title>${plan.title}</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
</head>
<body>
    <nav class="navbar">
        <div class="container">
            <a href="/" class="logo">${plan.title}</a>
            <button class="mobile-menu-btn" aria-label="Menü">
                <span></span><span></span><span></span>
            </button>
            <ul class="nav-links">
                ${plan.structure.sections.map(s => `<li><a href="#${s}">${capitalizeFirst(s)}</a></li>`).join('\n                ')}
            </ul>
        </div>
    </nav>

    <main>
${sections}
    </main>

    <footer class="footer">
        <div class="container">
            <div class="footer-content">
                <div class="footer-brand">
                    <h3>${plan.title}</h3>
                    <p>${plan.description.substring(0, 100)}</p>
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

// Section Generator
function generateSection(sectionType, plan) {
  const sectionTemplates = {
    hero: `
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
        <section id="about" class="about">
            <div class="container">
                <div class="about-content">
                    <div class="about-text">
                        <h2 class="section-title">Über uns</h2>
                        <p>${plan.content.aboutText || 'Wir sind leidenschaftlich daran interessiert, außergewöhnliche digitale Erlebnisse zu schaffen.'}</p>
                    </div>
                    <div class="about-image">
                        <div class="image-placeholder"></div>
                    </div>
                </div>
            </div>
        </section>`,

    contact: `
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
                    </div>
                </div>
            </div>
        </section>`,

    portfolio: `
        <section id="portfolio" class="portfolio">
            <div class="container">
                <h2 class="section-title">Portfolio</h2>
                <div class="portfolio-grid">
                    <div class="portfolio-item"><div class="portfolio-image"></div><div class="portfolio-overlay"><h3>Projekt 1</h3></div></div>
                    <div class="portfolio-item"><div class="portfolio-image"></div><div class="portfolio-overlay"><h3>Projekt 2</h3></div></div>
                    <div class="portfolio-item"><div class="portfolio-image"></div><div class="portfolio-overlay"><h3>Projekt 3</h3></div></div>
                </div>
            </div>
        </section>`,

    pricing: `
        <section id="pricing" class="pricing">
            <div class="container">
                <h2 class="section-title">Preise</h2>
                <div class="pricing-grid">
                    <div class="pricing-card">
                        <h3>Starter</h3>
                        <div class="price">€29<span>/Monat</span></div>
                        <ul><li>✓ Feature 1</li><li>✓ Feature 2</li></ul>
                        <a href="#contact" class="btn btn-outline">Auswählen</a>
                    </div>
                    <div class="pricing-card featured">
                        <h3>Professional</h3>
                        <div class="price">€79<span>/Monat</span></div>
                        <ul><li>✓ Alle Starter Features</li><li>✓ Feature 3</li></ul>
                        <a href="#contact" class="btn btn-primary">Auswählen</a>
                    </div>
                </div>
            </div>
        </section>`,

    team: `
        <section id="team" class="team">
            <div class="container">
                <h2 class="section-title">Unser Team</h2>
                <div class="team-grid">
                    <div class="team-member"><div class="member-image"></div><h3>Max Mustermann</h3><p>CEO</p></div>
                    <div class="team-member"><div class="member-image"></div><h3>Anna Schmidt</h3><p>Design</p></div>
                </div>
            </div>
        </section>`,

    testimonials: `
        <section id="testimonials" class="testimonials">
            <div class="container">
                <h2 class="section-title">Kundenstimmen</h2>
                <div class="testimonials-grid">
                    <div class="testimonial-card">
                        <p>"Fantastische Arbeit!"</p>
                        <div class="testimonial-author"><strong>Maria L.</strong></div>
                    </div>
                </div>
            </div>
        </section>`,

    faq: `
        <section id="faq" class="faq">
            <div class="container">
                <h2 class="section-title">Häufige Fragen</h2>
                <div class="faq-list">
                    <div class="faq-item">
                        <button class="faq-question">Was kostet es?<span class="faq-icon">+</span></button>
                        <div class="faq-answer"><p>Kontaktieren Sie uns für ein Angebot.</p></div>
                    </div>
                </div>
            </div>
        </section>`,

    gallery: `
        <section id="gallery" class="gallery">
            <div class="container">
                <h2 class="section-title">Galerie</h2>
                <div class="gallery-grid">
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                    <div class="gallery-item"><div class="gallery-image"></div></div>
                </div>
            </div>
        </section>`
  };

  return sectionTemplates[sectionType] || '';
}

// Template CSS Generator (komprimiert)
function generateTemplateCSS(plan) {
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
    --radius: 8px;
    --transition: all 0.3s ease;
}

* { margin: 0; padding: 0; box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { font-family: ${fontFamily}; color: var(--text); line-height: 1.6; }
.container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
h1, h2, h3 { font-weight: 700; line-height: 1.2; }
h1 { font-size: 3rem; } h2 { font-size: 2.25rem; }

.section-title { text-align: center; margin-bottom: 3rem; }
.section-title::after { content: ''; display: block; width: 60px; height: 4px; background: var(--primary); margin: 1rem auto 0; border-radius: 2px; }

.btn { display: inline-block; padding: 12px 28px; border-radius: var(--radius); font-weight: 600; text-decoration: none; transition: var(--transition); cursor: pointer; border: none; }
.btn-primary { background: var(--primary); color: white; }
.btn-primary:hover { background: var(--primary-dark); transform: translateY(-2px); }
.btn-outline { border: 2px solid var(--primary); color: var(--primary); background: transparent; }

.navbar { position: fixed; top: 0; left: 0; right: 0; background: rgba(255,255,255,0.95); backdrop-filter: blur(10px); box-shadow: var(--shadow); z-index: 1000; padding: 1rem 0; }
.navbar .container { display: flex; justify-content: space-between; align-items: center; }
.logo { font-size: 1.5rem; font-weight: 700; color: var(--primary); text-decoration: none; }
.nav-links { display: flex; list-style: none; gap: 2rem; }
.nav-links a { color: var(--text); text-decoration: none; font-weight: 500; transition: var(--transition); }
.nav-links a:hover { color: var(--primary); }
.mobile-menu-btn { display: none; flex-direction: column; gap: 5px; background: none; border: none; cursor: pointer; }
.mobile-menu-btn span { display: block; width: 25px; height: 3px; background: var(--text); border-radius: 3px; }

.hero { min-height: 100vh; display: flex; align-items: center; background: linear-gradient(135deg, var(--bg-alt), var(--bg)); padding-top: 80px; }
.hero-content { max-width: 700px; }
.hero h1 { font-size: 3.5rem; margin-bottom: 1.5rem; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.hero p { font-size: 1.25rem; color: var(--text-light); margin-bottom: 2rem; }

.features, .about, .contact, .portfolio, .pricing, .team, .testimonials, .faq, .gallery { padding: 6rem 0; }
.features { background: var(--bg); }
.about, .portfolio, .team, .faq { background: var(--bg-alt); }

.features-grid, .portfolio-grid, .pricing-grid, .team-grid, .testimonials-grid, .gallery-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 2rem; }
.feature-card, .pricing-card, .testimonial-card { padding: 2rem; background: var(--bg); border-radius: var(--radius); box-shadow: var(--shadow); text-align: center; transition: var(--transition); }
.feature-card:hover, .pricing-card:hover { transform: translateY(-5px); }
.feature-icon { font-size: 3rem; margin-bottom: 1rem; }

.about-content, .contact-content { display: grid; grid-template-columns: 1fr 1fr; gap: 4rem; align-items: center; }
.image-placeholder, .member-image, .portfolio-image, .gallery-image { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); border-radius: var(--radius); height: 250px; }
.member-image { width: 150px; height: 150px; border-radius: 50%; margin: 0 auto 1rem; }

.contact-form { background: var(--bg-alt); padding: 2rem; border-radius: var(--radius); }
.form-group { margin-bottom: 1.5rem; }
.form-group label { display: block; margin-bottom: 0.5rem; font-weight: 500; }
.form-group input, .form-group textarea { width: 100%; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: inherit; }
.form-group input:focus, .form-group textarea:focus { outline: none; border-color: var(--primary); }

.pricing-card.featured { border: 2px solid var(--primary); transform: scale(1.05); }
.price { font-size: 3rem; font-weight: 700; color: var(--primary); }
.price span { font-size: 1rem; color: var(--text-light); }
.pricing-card ul { list-style: none; margin: 1.5rem 0; }
.pricing-card li { padding: 0.5rem 0; }

.testimonial-card { border-left: 4px solid var(--primary); text-align: left; }
.testimonial-card p { font-style: italic; margin-bottom: 1rem; }

.faq-list { max-width: 700px; margin: 0 auto; }
.faq-question { width: 100%; display: flex; justify-content: space-between; padding: 1rem; background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); cursor: pointer; }
.faq-answer { max-height: 0; overflow: hidden; transition: var(--transition); }
.faq-item.active .faq-answer { max-height: 200px; padding: 1rem; }

.portfolio-item { position: relative; overflow: hidden; border-radius: var(--radius); cursor: pointer; }
.portfolio-overlay { position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(transparent, rgba(0,0,0,0.8)); color: white; padding: 2rem 1rem 1rem; transform: translateY(100%); transition: var(--transition); }
.portfolio-item:hover .portfolio-overlay { transform: translateY(0); }

.footer { background: var(--text); color: white; padding: 4rem 0 2rem; }
.footer-content { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 4rem; margin-bottom: 3rem; }
.footer-links ul { list-style: none; }
.footer-links a { color: rgba(255,255,255,0.7); text-decoration: none; }
.footer-bottom { border-top: 1px solid rgba(255,255,255,0.1); padding-top: 2rem; text-align: center; color: rgba(255,255,255,0.5); }

@media (max-width: 768px) {
    h1 { font-size: 2.25rem; }
    .hero h1 { font-size: 2.5rem; }
    .mobile-menu-btn { display: flex; }
    .nav-links { position: absolute; top: 100%; left: 0; right: 0; flex-direction: column; background: white; padding: 1rem; display: none; }
    .nav-links.active { display: flex; }
    .about-content, .contact-content, .footer-content { grid-template-columns: 1fr; }
    .pricing-card.featured { transform: none; }
}`;
}

// Template JS Generator (komprimiert)
function generateTemplateJS(plan) {
  return `document.addEventListener('DOMContentLoaded', function() {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', () => navLinks.classList.toggle('active'));

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) { target.scrollIntoView({ behavior: 'smooth' }); navLinks.classList.remove('active'); }
        });
    });

    document.querySelectorAll('.faq-item').forEach(item => {
        const q = item.querySelector('.faq-question');
        if (q) q.addEventListener('click', () => {
            document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
            item.classList.toggle('active');
        });
    });

    const form = document.getElementById('contactForm');
    if (form) form.addEventListener('submit', function(e) {
        e.preventDefault();
        alert('Vielen Dank für Ihre Nachricht!');
        this.reset();
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('animate-in'); });
    }, { threshold: 0.1 });
    document.querySelectorAll('section').forEach(s => observer.observe(s));
});

document.head.insertAdjacentHTML('beforeend', '<style>section{opacity:0;transform:translateY(20px);transition:opacity .6s,transform .6s}section.animate-in{opacity:1;transform:translateY(0)}</style>');`;
}

// React Files Generator
function generateReactFiles(plan) {
  return [
    {
      path: 'src/App.jsx',
      type: 'jsx',
      content: `import React from 'react';
import './App.css';

export default function App() {
  return (
    <div className="app">
      <nav className="navbar"><div className="container"><a href="/" className="logo">${plan.title}</a></div></nav>
      <main>
        <section className="hero"><div className="container"><h1>${plan.content.heroTitle}</h1><p>${plan.content.heroSubtitle}</p></div></section>
      </main>
    </div>
  );
}`
    },
    {
      path: 'package.json',
      type: 'json',
      content: JSON.stringify({
        name: plan.title.toLowerCase().replace(/\s+/g, '-'),
        version: '1.0.0',
        scripts: { dev: 'vite', build: 'vite build' },
        dependencies: { react: '^18.2.0', 'react-dom': '^18.2.0' },
        devDependencies: { vite: '^5.0.0', '@vitejs/plugin-react': '^4.2.0' }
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
  generateCode,
  AI_PROVIDER
};
