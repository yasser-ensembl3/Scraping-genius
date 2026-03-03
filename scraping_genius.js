const puppeteer = require('puppeteer');

async function scrapeGenius(searchTerm) {
  if (!searchTerm) {
    console.error('Erreur: Aucun terme de recherche fourni');
    console.error('Usage: node scrape-single-page.js "nom de la chanson"');
    process.exit(1);
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-blink-features=AutomationControlled',
      '--disable-features=VizDisplayCompositor',
      '--disable-web-security',
      '--disable-features=site-per-process'
    ]
  });

  const page = await browser.newPage();

  // Configuration anti-détection complète
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    });
    
    // Supprimer les traces d'automation
    delete window.navigator.__proto__.webdriver;
    
    // Simuler un vrai navigateur
    window.chrome = {
      runtime: {},
    };
    
    Object.defineProperty(navigator, 'languages', {
      get: () => ['en-US', 'en'],
    });
    
    Object.defineProperty(navigator, 'plugins', {
      get: () => [1, 2, 3, 4, 5],
    });
  });

  // Headers réalistes
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Upgrade-Insecure-Requests': '1'
  });

  try {
    // Navigation vers Genius
    await page.goto('https://genius.com/', { 
      waitUntil: 'domcontentloaded',
      timeout: 120000 
    });
    
    // Attendre un peu que la page se stabilise
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Attendre et remplir la barre de recherche
    await page.waitForSelector('input[name="q"]', { visible: true, timeout: 30000 });
    await page.type('input[name="q"]', searchTerm);

    // Déclencher la recherche (Entrée)
    await page.keyboard.press('Enter');

    // Attendre les résultats de recherche
    await page.waitForSelector('a.mini_card', { visible: true, timeout: 30000 });

    // Récupérer le premier lien
    const firstResultLink = await page.evaluate(() => {
      const firstLink = document.querySelector('a.mini_card');
      return firstLink ? firstLink.href : null;
    });

    await browser.close();

    if (firstResultLink) {
      console.log(firstResultLink);
      return firstResultLink;
    } else {
      console.error('Aucun résultat trouvé');
      process.exit(1);
    }

  } catch (error) {
    await browser.close();
    console.error('Erreur lors du scraping:', error.message);
    process.exit(1);
  }
}

// Récupérer le terme de recherche depuis les arguments de ligne de commande
const searchTerm = process.argv[2];

scrapeGenius(searchTerm).catch(console.error);