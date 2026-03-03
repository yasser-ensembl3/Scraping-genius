const puppeteer = require('puppeteer');

// Récupérer l'URL depuis les arguments
const targetUrl = process.argv[2];

if (!targetUrl) {
  console.error('URL manquante');
  process.exit(1);
}

async function scrapePage(url) {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-blink-features=AutomationControlled',
      '--disable-web-security',
      '--disable-features=VizDisplayCompositor'
    ]
  });

  const page = await browser.newPage();
  
  // Headers plus réalistes
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  await page.setExtraHTTPHeaders({
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
  });

  // Désactiver les images et CSS pour accélérer
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    if(req.resourceType() == 'stylesheet' || req.resourceType() == 'image'){
      req.abort();
    } else {
      req.continue();
    }
  });
  
  try {
    console.log('Tentative de navigation vers:', url);
    
    // Timeout plus long et stratégie différente
    await page.goto(url, { 
      waitUntil: 'domcontentloaded', // Moins strict que networkidle0
      timeout: 60000 // Timeout plus long
    });

    // Attendre un élément spécifique de la page
    try {
      await page.waitForSelector('body', { timeout: 10000 });
      console.log('Page chargée avec succès');
    } catch (e) {
      console.log('Timeout sur waitForSelector, mais on continue...');
    }

    // Petit délai pour laisser le JS s'exécuter
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Vérifier si on a été bloqué ou redirigé
    const currentUrl = page.url();
    console.log('URL actuelle:', currentUrl);
    
    if (currentUrl.includes('captcha') || currentUrl.includes('blocked')) {
      throw new Error('Page bloquée ou captcha détecté');
    }

    // Récupérer le title pour vérifier que la page est bien chargée
    const title = await page.title();
    console.log('Titre de la page:', title);

    // Récupérer tout le HTML
    const html = await page.content();
    
    await browser.close();
    
    // Afficher le HTML
    console.log(html);
    
  } catch (error) {
    await browser.close();
    console.error('Erreur détaillée:', error.message);
    
    // Messages d'aide selon le type d'erreur
    if (error.message.includes('timeout')) {
      console.error('\nSuggestions pour résoudre le timeout:');
      console.error('1. Le site peut avoir une protection anti-bot');
      console.error('2. Essayez avec --headless=false pour voir ce qui se passe');
      console.error('3. Vérifiez si un captcha est requis');
      console.error('4. Le site peut bloquer votre IP temporairement');
    }
    
    process.exit(1);
  }
}

scrapePage(targetUrl);