# VoCanary

**Learn Spanish and French, a little at a time.**
A Duolingo-style language learning website built for CSIT 337 (Final Project).

## Team

| Role | Name |
|---|---|
| Team leader | Aboubacar Cisse |
| Member | Arohi Vaghani |
| Member | Andy Mora |

GitHub: https://github.com/ArohiVaghani90/vocanary

## What's in this folder

```
├── README.md            this file
├── code/
│   └── vocanary/        the website (HTML, CSS, JavaScript)
├── documentation/       Part A: final project report (PDF)
└── presentation/        Part B: presentation slides
```

## How to run the website

The site uses no server code, but it calls online APIs, so you need an internet connection.

**Option 1: VS Code Live Server (recommended)**
1. Open the `code/vocanary` folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

**Option 2: Python**
1. Open a terminal in `code/vocanary`.
2. Run `python3 -m http.server 8000`.
3. Go to http://localhost:8000 in your browser.

Opening `index.html` by double-clicking it also works in most browsers.

**First visit:** the splash screen opens the log in page. Click **Create an account**, sign up, then log in.

## Pages

| Page | File | What it does |
|---|---|---|
| Splash screen | `index.html` | Canary mascot and a loading bar, then opens Log in after 4 seconds |
| Sign up | `register.html` | Create an account (name, e-mail, password, language, daily goal) |
| Log in | `login.html` | Checks the e-mail and password, with a "Remember me" option |
| Home | `home.html` | Welcome message, quick links, Word of the day (live from APIs), courses |
| Courses | `spanish.html`, `french.html` | Lesson list with progress, language facts, culture, phrasebook |
| Lessons | `spanish-lesson1-3.html`, `french-lesson1-3.html` | Vocabulary table + 3-part quiz (multiple choice, fill in the blank, matching) |
| Lesson complete | `*-lesson*-done.html` | Celebration, XP earned, countdown to the next lesson |
| Translator | `translate.html` | Translate between English, Spanish and French (live API), save words |
| Explore | `explore.html` | Wikipedia summary of the language + table of countries where it is official (live APIs) |
| Search | `search.html` | Search bar on every page: translations, matching countries and a Wikipedia summary |
| Profile | `profile.html` | XP, day streak, hearts, daily goal, lessons finished, saved words, settings |

## Files

| File | Purpose | Written by |
|---|---|---|
| `*.html` | Page structure for every page | Arohi Vaghani, Andy |
| `style.css` | All styling (one shared style sheet) | Arohi Vaghani, Andy |
| `script.js` | Lessons: quiz scoring, XP, saved progress, celebration countdown | Aboubacar |
| `features.js` | Final features: accounts, APIs, search, word of the day, profile | Aboubacar |

Every file has comments describing what it does and who contributed.

## External APIs

All four are free and need no API key.

| API | Used for | Documentation |
|---|---|---|
| MyMemory Translation API | Translator, search translations, word of the day | https://mymemory.translated.net/doc/spec.php |
| Wikipedia REST API | Language summaries (Explore), search summaries | https://en.wikipedia.org/api/rest_v1/ |
| Wikidata Query Service (SPARQL) | Countries, capitals, population, flags (Explore, search) | https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service |
| Datamuse API | English words for the word of the day | https://www.datamuse.com/api/ |

Flag images are loaded from Wikimedia Commons (https://commons.wikimedia.org) through the Wikidata results.

We first planned to use the REST Countries API, but its free v3.1 version is deprecated and the current version requires an API key, so we used Wikidata instead.

## Fonts and images

- **Font:** "Lato" by Lukasz Dziedzic, Google Fonts, SIL Open Font License 1.1: https://fonts.google.com/specimen/Lato
- **Images:** none are stored in the project. The canary logo, mascot, Spanish and French flags and confetti are drawn with CSS. Flag pictures on the Explore and Search pages and article pictures come from Wikimedia through the APIs above.

## Libraries

None. The site uses plain HTML5, CSS3 and JavaScript.

## References

- W3Schools HTML tutorials (forms, input types, tables, details/summary, meter, meta refresh): https://www.w3schools.com/html/
- W3Schools CSS tutorials (dropdowns, gradients, animations, flexbox, media queries, box sizing, multiple columns): https://www.w3schools.com/css/
- W3Schools JavaScript Fetch API: https://www.w3schools.com/js/js_api_fetch.asp
- W3Schools Web Storage API (localStorage): https://www.w3schools.com/js/js_api_web_storage.asp
- W3Schools JavaScript Promises: https://www.w3schools.com/js/js_promise.asp
- MDN Web Docs, URLSearchParams: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams
- MDN Web Docs, CSS scroll() for scroll-driven animations: https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline/scroll
- Language facts on the course pages: Instituto Cervantes, *El español en el mundo* (2025); Organisation internationale de la Francophonie (2022)
- Design inspiration: Duolingo (https://www.duolingo.com). VoCanary is a student project and is not affiliated with Duolingo.

## Known limitations

- Accounts are saved in the browser (localStorage), not on a server, so they only exist on the computer where they were created, and passwords are not encrypted. A real site would store accounts on a server.
- Lesson scores are shared by everyone who uses the same browser.
- The lesson vocabulary and quiz answers are written into the lesson pages, because each quiz needs a fixed answer key. The real-world information (translations, word of the day, countries, language summaries, search results) comes from the APIs.
- MyMemory has a free daily translation limit. If it is reached, the site shows a message instead of a translation.
