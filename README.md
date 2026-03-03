# Scraping Genius

n8n workflow that scrapes song lyrics from Genius.com using Puppeteer-based Node.js scripts. Takes a song title and artist as input, searches Genius, extracts and cleans the lyrics, and appends the result to a Google Sheet.

## What It Does

```
n8n Form (Song title + Artist)
    │
    ├── 1. scraping_genius.js → Search Genius.com → return song URL
    ├── 2. scrape-single-page.js → Fetch full HTML of song page
    ├── 3. n8n HTML node → Extract lyrics via CSS selectors
    ├── 4. n8n Code node → Clean & filter lyrics sections
    └── 5. Google Sheets node → Append (Title, Lyrics, URL)
```

## Architecture

```
Scraping genius/
├── Scraping genius.com.json     # n8n workflow definition (import into n8n)
├── scraping_genius.js           # Puppeteer script: search Genius.com → return URL
├── scrape-single-page.js        # Puppeteer script: fetch page HTML content
└── README.md
```

## n8n Workflow

### Node Chain

```
Form Trigger → Execute Command → Execute Command1 → HTML Extract → Code → Google Sheets
```

| Node | Type | What It Does |
|------|------|-------------|
| **On form submission** | Form Trigger | Collects song title (required) + artist (optional) |
| **Execute Command** | Execute Command | Runs `scraping_genius.js` with search term |
| **Execute Command1** | Execute Command | Runs `scrape-single-page.js` with the Genius URL |
| **HTML1** | HTML Extractor | Extracts lyrics containers + song title via CSS selectors |
| **Code** | JavaScript Code | Cleans lyrics (removes metadata, filters song sections) |
| **Genius** | Google Sheets | Appends Title, Lyrics, URL to spreadsheet |

### CSS Selectors Used

- **Lyrics**: `[data-lyrics-container="true"]` (returns array of all lyrics sections)
- **Title**: `[class*="SongHeader-desktop__HiddenMask-"]`

### Lyrics Cleaning (Code Node)

The JavaScript code node processes raw extracted text:

1. Removes "Read More" descriptive text
2. Removes internal reference links (`[/digit/...]`)
3. Removes navigation sections and translation links
4. Normalizes whitespace (max 3 newlines → 2)
5. Filters sections — keeps only recognized song markers:
   - `[Verse]`, `[Chorus]`, `[Pre-Chorus]`, `[Post-Chorus]`
   - `[Bridge]`, `[Outro]`, `[Intro]`
6. Combines valid sections with double newline separators

## Puppeteer Scripts

### scraping_genius.js — Search

Searches Genius.com and returns the first result URL.

```bash
node scraping_genius.js "Artist Song Title"
# Output: https://genius.com/Artist-song-title-lyrics
```

**Process:**
1. Launch headless Puppeteer with anti-detection flags
2. Navigate to `genius.com`
3. Fill search input (`input[name="q"]`) and press Enter
4. Wait for results (`a.mini_card` selector)
5. Extract and return the first result's href

### scrape-single-page.js — Fetch Page

Fetches the full HTML content of a Genius song page.

```bash
node scrape-single-page.js "https://genius.com/Artist-song-title-lyrics"
# Output: full HTML to stdout
```

**Process:**
1. Launch headless Puppeteer
2. Block CSS and image requests (performance optimization)
3. Navigate to the song URL
4. Wait 3 seconds for JavaScript execution
5. Check for captcha/blocking
6. Output full HTML via stdout

### Anti-Detection Measures

Both scripts implement:
- `navigator.webdriver` property removal
- Chrome runtime simulation
- Realistic User-Agent (Chrome 120 on macOS)
- Full HTTP header spoofing (Accept-Language, Sec-Fetch-*, etc.)
- Puppeteer flags: `--disable-blink-features=AutomationControlled`, `--no-sandbox`

## Google Sheets Output

| Column | Source |
|--------|--------|
| Titre | Song title extracted from HTML |
| Lyrics | Cleaned lyrics text |
| url | Genius.com URL |

**Sheet**: Connected via Google Sheets OAuth2 (n8n credential).

## Setup

### Prerequisites

- n8n (self-hosted or cloud)
- Node.js 18+
- Puppeteer installed (`npm install puppeteer`)
- Google Sheets OAuth2 credentials configured in n8n

### Installation

1. Place the `.js` scripts in a directory accessible by n8n:
   ```bash
   mkdir -p ~/mon-projet-puppeteer
   cp scraping_genius.js scrape-single-page.js ~/mon-projet-puppeteer/
   cd ~/mon-projet-puppeteer && npm init -y && npm install puppeteer
   ```

2. Import the workflow into n8n:
   - Open n8n → Workflows → Import from file
   - Select `Scraping genius.com.json`

3. Update script paths in the workflow:
   - **Execute Command** node: update path to `scraping_genius.js`
   - **Execute Command1** node: update path to `scrape-single-page.js`

4. Configure Google Sheets credentials in n8n:
   - Create Google Sheets OAuth2 credential
   - Create a Google Sheet with columns: `Titre`, `Lyrics`, `url`
   - Update the document ID in the **Genius** node

5. Activate the workflow — the form will be available at the n8n webhook URL.

## Usage

1. Open the n8n form URL
2. Enter the song title (required) and artist (optional)
3. Submit — the workflow scrapes Genius and appends the result to Google Sheets
4. Check the Google Sheet for the extracted lyrics

## Tech Stack

| Component | Technology |
|-----------|------------|
| Workflow | n8n (form trigger, execute command, HTML extract, code, Google Sheets) |
| Scraping | Puppeteer (headless Chrome) |
| Runtime | Node.js |
| Storage | Google Sheets API (OAuth2) |
| Target | Genius.com |
