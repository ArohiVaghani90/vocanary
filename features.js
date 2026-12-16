/* VoCanary features.js | JS: Aboubacar | APIs: MyMemory, Wikipedia, Wikidata, Datamuse */

(function () {
   "use strict";

   /* Settings */

   var USERS_KEY = "vocanary-users";
   var SESSION_KEY = "vocanary-session";
   var PROGRESS_KEY = "vocanary-progress";
   var WOTD_KEY = "vocanary-wotd";

   // Public pages
   var PUBLIC_PAGES = ["index.html", "login.html", "register.html"];

   // Languages
   var LANGUAGES = {
      spanish: { name: "Spanish", code: "es", wikidata: "Q1321", wiki: "Spanish_language" },
      french:  { name: "French",  code: "fr", wikidata: "Q150",  wiki: "French_language" }
   };

   // Lesson titles
   var LESSON_TITLES = { 1: "Greetings & Polite Phrases", 2: "Food & Drinks", 3: "Numbers 1-10" };

   // Word-of-the-day topics
   var WOTD_TOPICS = ["food", "animal", "travel", "family", "weather", "school", "music", "home"];

   var HEARTS_PER_DAY = 5;
   var MINUTES_PER_LESSON = 5;


   /* Helpers */

   // Read from storage
   function readJSON(storage, key, fallback) {
      try {
         var value = JSON.parse(storage.getItem(key));
         return value === null || value === undefined ? fallback : value;
      } catch (e) {
         return fallback;
      }
   }

   // Save to storage
   function writeJSON(storage, key, value) {
      try {
         storage.setItem(key, JSON.stringify(value));
      } catch (e) {
         // Storage blocked
      }
   }

   function byId(id) {
      return document.getElementById(id);
   }

   // Make an element
   function make(tag, className, text) {
      var el = document.createElement(tag);
      if (className) {
         el.className = className;
      }
      if (text !== undefined && text !== null) {
         el.textContent = text;
      }
      return el;
   }

   // Empty an element
   function clear(node) {
      while (node && node.firstChild) {
         node.removeChild(node.firstChild);
      }
   }

   // Show a message
   function showMessage(id, text, type) {
      var box = byId(id);
      if (!box) {
         return;
      }
      box.textContent = text;
      box.className = "form-message" + (type ? " " + type : "");
   }

   // Current page
   function pageName() {
      var name = window.location.pathname.split("/").pop();
      return name || "index.html";
   }

   // Read ?param
   function urlParam(name) {
      return new URLSearchParams(window.location.search).get(name) || "";
   }

   function pad(n) {
      return n < 10 ? "0" + n : String(n);
   }

   // YYYY-MM-DD
   function dateKey(date) {
      return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
   }

   function today() {
      return dateKey(new Date());
   }

   // Add commas
   function formatNumber(n) {
      return Number(n).toLocaleString("en-US");
   }

   // Fetch JSON
   function getJSON(url) {
      return fetch(url).then(function (response) {
         if (!response.ok) {
            throw new Error("HTTP " + response.status);
         }
         return response.json();
      });
   }


   /* Accounts */

   function getUsers() {
      return readJSON(localStorage, USERS_KEY, {});
   }

   function saveUsers(users) {
      writeJSON(localStorage, USERS_KEY, users);
   }

   // Lower-case e-mail
   function normalizeEmail(email) {
      return String(email || "").trim().toLowerCase();
   }

   // Signed-in e-mail
   function sessionEmail() {
      return readJSON(localStorage, SESSION_KEY, null) || readJSON(sessionStorage, SESSION_KEY, null);
   }

   // Current user
   function currentUser() {
      var email = sessionEmail();
      var users = getUsers();
      return email && users[email] ? users[email] : null;
   }

   // Save user
   function saveUser(user) {
      var users = getUsers();
      users[user.email] = user;
      saveUsers(users);
   }

   function signIn(email, remember) {
      signOut();
      writeJSON(remember ? localStorage : sessionStorage, SESSION_KEY, email);
   }

   function signOut() {
      try {
         localStorage.removeItem(SESSION_KEY);
         sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {
      }
   }

   // Sign up
   function initRegister() {
      var form = byId("register-form");
      if (!form) {
         return;
      }
      // HTML5 checks run first
      form.addEventListener("submit", function (event) {
         event.preventDefault();
         var name = byId("reg-name").value.trim();
         var email = normalizeEmail(byId("reg-email").value);
         var password = byId("reg-password").value;
         var confirm = byId("reg-confirm").value;
         var language = byId("reg-french").checked ? "french" : "spanish";
         var goal = Number(byId("reg-goal").value) || 10;

         if (password !== confirm) {
            showMessage("register-message", "The two passwords don't match.");
            byId("reg-confirm").focus();
            return;
         }
         var users = getUsers();
         if (users[email]) {
            showMessage("register-message", "There is already an account with that e-mail. Try logging in.");
            return;
         }
         users[email] = {
            name: name,
            email: email,
            password: password,
            language: language,
            goal: goal,
            joined: today(),
            activity: {},      // stats per day
            history: [],       // recent translations
            savedWords: []     // saved words
         };
         saveUsers(users);
         showMessage("register-message", "Account created! Taking you to log in...", "success");
         window.setTimeout(function () {
            window.location.href = "login.html?email=" + encodeURIComponent(email);
         }, 900);
      });
   }

   // Log in
   function initLogin() {
      var form = byId("login-form");
      if (!form) {
         return;
      }
      // Already signed in
      if (currentUser()) {
         window.location.replace("home.html");
         return;
      }
      // From sign up
      var fromRegister = urlParam("email");
      if (fromRegister) {
         byId("login-email").value = fromRegister;
         byId("login-password").focus();
         showMessage("login-message", "Account created. Log in with your new password.", "success");
      }
      form.addEventListener("submit", function (event) {
         event.preventDefault();
         var email = normalizeEmail(byId("login-email").value);
         var password = byId("login-password").value;
         var user = getUsers()[email];
         if (!user || user.password !== password) {
            showMessage("login-message", "Wrong e-mail or password. Please try again.");
            byId("login-password").value = "";
            return;
         }
         signIn(email, byId("login-remember").checked);
         window.location.href = "home.html";
      });
   }

   // Log out
   function initLogoutLinks() {
      Array.prototype.forEach.call(document.querySelectorAll('a[href="login.html"]'), function (link) {
         if (/log out/i.test(link.textContent)) {
            link.addEventListener("click", signOut);
         }
      });
   }

   // Splash
   function initSplash() {
      if (currentUser()) {
         window.setTimeout(function () {
            window.location.replace("home.html");
         }, 2500);
      }
   }


   /* API calls */

   // MyMemory translation
   function translate(text, from, to) {
      var url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) +
         "&langpair=" + encodeURIComponent(from + "|" + to);
      return getJSON(url).then(function (data) {
         var status = Number(data.responseStatus);
         if (status !== 200 || !data.responseData) {
            throw new Error(data.responseDetails || "Translation not available");
         }
         return data.responseData.translatedText;
      });
   }

   // Wikipedia summary
   function wikiSummary(title) {
      var url = "https://en.wikipedia.org/api/rest_v1/page/summary/" +
         encodeURIComponent(title.replace(/ /g, "_"));
      return getJSON(url);
   }

   // Wikidata query
   function wikidata(query) {
      var url = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query);
      return getJSON(url).then(function (data) {
         return data.results.bindings;
      });
   }

   // Wikidata value
   function cell(row, name) {
      return row[name] ? row[name].value : "";
   }

   // Countries by language
   // P37 language, P36 capital, P1082 population, P41 flag, P30 continent
   function countriesSpeaking(lang) {
      var query =
         "SELECT ?country ?countryLabel (SAMPLE(?capitalName) AS ?capital) " +
         "(MAX(?pop) AS ?population) (SAMPLE(?flagImage) AS ?flag) (SAMPLE(?continentName) AS ?continent) WHERE { " +
         "VALUES ?type { wd:Q6256 wd:Q3624078 } " +
         "?country wdt:P31 ?type ; wdt:P37 wd:" + LANGUAGES[lang].wikidata + " . " +
         "FILTER NOT EXISTS { ?country wdt:P576 ?ended } " +
         "OPTIONAL { ?country wdt:P36 ?cap . ?cap rdfs:label ?capitalName . FILTER(LANG(?capitalName) = 'en') } " +
         "OPTIONAL { ?country wdt:P1082 ?pop } " +
         "OPTIONAL { ?country wdt:P41 ?flagImage } " +
         "OPTIONAL { ?country wdt:P30 ?cont . ?cont rdfs:label ?continentName . FILTER(LANG(?continentName) = 'en') } " +
         "SERVICE wikibase:label { bd:serviceParam wikibase:language 'en'. } " +
         "} GROUP BY ?country ?countryLabel ORDER BY DESC(?population)";
      return wikidata(query).then(rowsToCountries);
   }

   // Countries by name
   function countriesNamed(words) {
      // Letters only
      var safe = words.toLowerCase().replace(/[^a-zà-ÿ \-]/g, "").trim();
      if (safe.length < 3) {
         return Promise.resolve([]);
      }
      var query =
         "SELECT ?country ?countryLabel (SAMPLE(?capitalName) AS ?capital) " +
         "(MAX(?pop) AS ?population) (SAMPLE(?flagImage) AS ?flag) (SAMPLE(?continentName) AS ?continent) WHERE { " +
         "VALUES ?type { wd:Q6256 wd:Q3624078 } " +
         "?country wdt:P31 ?type ; rdfs:label ?name . " +
         "FILTER(LANG(?name) = 'en' && CONTAINS(LCASE(?name), '" + safe + "')) " +
         "FILTER NOT EXISTS { ?country wdt:P576 ?ended } " +
         "OPTIONAL { ?country wdt:P36 ?cap . ?cap rdfs:label ?capitalName . FILTER(LANG(?capitalName) = 'en') } " +
         "OPTIONAL { ?country wdt:P1082 ?pop } " +
         "OPTIONAL { ?country wdt:P41 ?flagImage } " +
         "OPTIONAL { ?country wdt:P30 ?cont . ?cont rdfs:label ?continentName . FILTER(LANG(?continentName) = 'en') } " +
         "SERVICE wikibase:label { bd:serviceParam wikibase:language 'en'. } " +
         "} GROUP BY ?country ?countryLabel ORDER BY DESC(?population) LIMIT 8";
      return wikidata(query).then(rowsToCountries);
   }

   // Rows to objects
   function rowsToCountries(rows) {
      return rows.map(function (row) {
         var flag = cell(row, "flag");
         return {
            name: cell(row, "countryLabel"),
            capital: cell(row, "capital"),
            population: cell(row, "population"),
            continent: cell(row, "continent"),
            flag: flag ? flag.replace(/^http:/, "https:") + "?width=40" : ""
         };
      });
   }

   // Datamuse words
   function relatedWords(topic) {
      return getJSON("https://api.datamuse.com/words?ml=" + encodeURIComponent(topic) + "&max=40")
         .then(function (list) {
            // Single words
            return list.map(function (item) { return item.word; })
               .filter(function (word) { return /^[a-z]{3,10}$/.test(word); });
         });
   }


   /* Page builders */

   // Flag image
   function flagImage(country) {
      if (!country.flag) {
         return make("span", "", "");
      }
      var img = make("img", "flag-img");
      img.src = country.flag;
      img.alt = "Flag of " + country.name;
      img.width = 32;
      return img;
   }

   // Wikipedia card
   function renderWiki(box, page) {
      clear(box);
      var wrap = make("div", "wiki-summary");
      if (page.thumbnail && page.thumbnail.source) {
         var img = make("img", "wiki-thumb");
         img.src = page.thumbnail.source;
         img.alt = page.title;
         wrap.appendChild(img);
      }
      var text = make("div", "wiki-text");
      text.appendChild(make("h3", "", page.title));
      text.appendChild(make("p", "", page.extract || "No summary available."));
      if (page.content_urls && page.content_urls.desktop) {
         var link = make("a", "", "Read more on Wikipedia");
         link.href = page.content_urls.desktop.page;
         link.target = "_blank";
         link.rel = "noopener";
         text.appendChild(link);
      }
      wrap.appendChild(text);
      box.appendChild(wrap);
   }

   // API error
   function renderError(box, text) {
      clear(box);
      box.appendChild(make("p", "api-error", text));
   }


   /* Home */

   function initHome(user) {
      var nameBox = byId("user-name");
      if (nameBox) {
         nameBox.textContent = user.name.split(" ")[0];
      }
      loadWordOfTheDay();
   }

   // Word of the day
   function loadWordOfTheDay() {
      var box = byId("word-of-day");
      if (!box) {
         return;
      }
      var saved = readJSON(localStorage, WOTD_KEY, null);
      if (saved && saved.date === today()) {
         renderWordOfTheDay(box, saved);
         return;
      }
      // Changes daily
      var day = Math.floor(Date.now() / 86400000);
      var topic = WOTD_TOPICS[day % WOTD_TOPICS.length];
      relatedWords(topic).then(function (words) {
         if (!words.length) {
            throw new Error("No words found");
         }
         var word = words[day % words.length];
         return Promise.all([translate(word, "en", "es"), translate(word, "en", "fr")])
            .then(function (results) {
               var entry = { date: today(), topic: topic, english: word, spanish: results[0], french: results[1] };
               writeJSON(localStorage, WOTD_KEY, entry);
               renderWordOfTheDay(box, entry);
            });
      }).catch(function () {
         renderError(box, "Couldn't load the word of the day. Check your internet connection and refresh.");
      });
   }

   function renderWordOfTheDay(box, entry) {
      clear(box);
      var wrap = make("div", "wotd");
      wrap.appendChild(make("p", "wotd-english", entry.english));
      var list = make("ul", "wotd-list");
      var es = make("li");
      es.appendChild(make("strong", "", "Spanish: "));
      es.appendChild(make("span", "", entry.spanish));
      var fr = make("li");
      fr.appendChild(make("strong", "", "French: "));
      fr.appendChild(make("span", "", entry.french));
      list.appendChild(es);
      list.appendChild(fr);
      wrap.appendChild(list);
      wrap.appendChild(make("p", "source-note",
         "Topic: " + entry.topic + " · Word from Datamuse, translations from MyMemory"));
      box.appendChild(wrap);
   }


   /* Translator (MyMemory) */

   function initTranslate(user) {
      var form = byId("translate-form");
      if (!form) {
         return;
      }
      var output = byId("translate-output");
      var last = null;   // for Save

      renderHistory(user);

      form.addEventListener("submit", function (event) {
         event.preventDefault();
         var text = byId("translate-input").value.trim();
         var from = byId("translate-from").value;
         var to = byId("translate-to").value;
         if (!text) {
            return;
         }
         if (from === to) {
            showMessage("translate-message", "Pick two different languages.");
            return;
         }
         showMessage("translate-message", "");
         output.textContent = "Translating...";
         output.className = "output-box";
         translate(text, from, to).then(function (result) {
            output.textContent = result;
            output.className = "output-box has-result";
            last = { text: text, result: result, from: from, to: to, date: today() };
            // Last 10
            var fresh = currentUser();
            fresh.history = [last].concat(fresh.history || []).slice(0, 10);
            saveUser(fresh);
            renderHistory(fresh);
         }).catch(function (error) {
            output.textContent = "Your translation will appear here.";
            output.className = "output-box";
            showMessage("translate-message",
               "Sorry, the translation service didn't answer (" + error.message + "). Try again in a moment.");
         });
      });

      byId("save-word").addEventListener("click", function () {
         if (!last) {
            showMessage("translate-message", "Translate something first, then save it.");
            return;
         }
         var fresh = currentUser();
         fresh.savedWords = fresh.savedWords || [];
         var exists = fresh.savedWords.some(function (w) { return w.text === last.text && w.to === last.to; });
         if (!exists) {
            fresh.savedWords.unshift(last);
            saveUser(fresh);
         }
         showMessage("translate-message", exists ? "Already in My words." : "Saved to My words on your Profile.", "success");
      });
   }

   // Translation line
   function translationLine(item) {
      var li = make("li");
      li.appendChild(make("strong", "", item.text));
      li.appendChild(document.createTextNode(" → " + item.result + " "));
      li.appendChild(make("span", "lang-pair", "(" + item.from.toUpperCase() + " → " + item.to.toUpperCase() + ")"));
      return li;
   }

   function renderHistory(user) {
      var list = byId("translate-history");
      if (!list || !user.history || !user.history.length) {
         return;
      }
      clear(list);
      user.history.forEach(function (item) {
         list.appendChild(translationLine(item));
      });
   }


   /* Explore (Wikipedia + Wikidata) */

   function initExplore(user) {
      var lang = urlParam("lang");
      if (!LANGUAGES[lang]) {
         lang = LANGUAGES[user.language] ? user.language : "spanish";
      }
      var info = LANGUAGES[lang];
      byId("explore-lang").value = lang;
      byId("language-title").textContent = "About " + info.name;

      // Wikipedia
      var summary = byId("language-summary");
      wikiSummary(info.wiki).then(function (page) {
         renderWiki(summary, page);
      }).catch(function () {
         renderError(summary, "Couldn't load the summary from Wikipedia. Check your connection and refresh.");
      });

      // Wikidata
      var rows = byId("country-rows");
      var count = byId("country-count");
      countriesSpeaking(lang).then(function (countries) {
         clear(rows);
         count.textContent = countries.length + " countries";
         countries.forEach(function (c) {
            var tr = make("tr");
            var flagCell = make("td");
            flagCell.appendChild(flagImage(c));
            tr.appendChild(flagCell);
            tr.appendChild(make("td", "word", c.name));
            tr.appendChild(make("td", "", c.capital || "-"));
            tr.appendChild(make("td", "", c.population ? formatNumber(c.population) : "-"));
            tr.appendChild(make("td", "", c.continent || "-"));
            rows.appendChild(tr);
         });
      }).catch(function () {
         count.textContent = "";
         clear(rows);
         var tr = make("tr");
         var td = make("td", "api-error", "Couldn't load the countries from Wikidata. Check your connection and refresh.");
         td.colSpan = 5;
         tr.appendChild(td);
         rows.appendChild(tr);
      });
   }


   /* Search */

   function initSearch() {
      var q = urlParam("q").trim();
      var type = urlParam("type") || "all";
      var input = byId("search-input");
      var status = byId("search-status");
      input.value = q;
      var top = byId("top-search");
      if (top) {
         top.value = q;
      }
      // Filter
      Array.prototype.forEach.call(document.querySelectorAll('input[name="type"]'), function (radio) {
         radio.checked = radio.value === type;
      });

      var boxes = {
         words: byId("result-translation").parentNode,
         countries: byId("result-countries").parentNode,
         wiki: byId("result-wiki").parentNode
      };

      if (!q) {
         status.textContent = "Type something above to search.";
         Object.keys(boxes).forEach(function (k) { boxes[k].style.display = "none"; });
         return;
      }
      status.textContent = "Results for “" + q + "”";

      // Show/hide cards
      boxes.words.style.display = type === "countries" ? "none" : "";
      boxes.wiki.style.display = type === "countries" ? "none" : "";
      boxes.countries.style.display = type === "words" ? "none" : "";

      if (type !== "countries") {
         searchTranslations(q);
         searchWikipedia(q);
      }
      if (type !== "words") {
         searchCountries(q);
      }
   }

   // MyMemory
   function searchTranslations(q) {
      var box = byId("result-translation");
      Promise.all([translate(q, "en", "es"), translate(q, "en", "fr")]).then(function (results) {
         clear(box);
         var list = make("ul", "history-list");
         [["Spanish", results[0]], ["French", results[1]]].forEach(function (pair) {
            var li = make("li");
            li.appendChild(make("strong", "", pair[0] + ": "));
            li.appendChild(make("span", "word", pair[1]));
            list.appendChild(li);
         });
         box.appendChild(list);
         box.appendChild(make("p", "source-note", "Source: MyMemory"));
      }).catch(function () {
         renderError(box, "Couldn't load translations right now.");
      });
   }

   // Wikidata
   function searchCountries(q) {
      var list = byId("result-countries");
      countriesNamed(q).then(function (countries) {
         clear(list);
         if (!countries.length) {
            list.appendChild(make("li", "empty-state", "No countries match “" + q + "”."));
            return;
         }
         countries.forEach(function (c) {
            var li = make("li", "country-result");
            li.appendChild(flagImage(c));
            li.appendChild(make("strong", "", " " + c.name));
            var details = [];
            if (c.capital) { details.push("capital " + c.capital); }
            if (c.population) { details.push(formatNumber(c.population) + " people"); }
            if (c.continent) { details.push(c.continent); }
            li.appendChild(make("span", "country-details", details.length ? " – " + details.join(", ") : ""));
            list.appendChild(li);
         });
      }).catch(function () {
         clear(list);
         list.appendChild(make("li", "api-error", "Couldn't load countries right now."));
      });
   }

   // Wikipedia
   function searchWikipedia(q) {
      var box = byId("result-wiki");
      wikiSummary(q).then(function (page) {
         renderWiki(box, page);
      }).catch(function () {
         renderError(box, "No Wikipedia article found for “" + q + "”.");
      });
   }


   /* Lesson complete */

   function initLessonDone(user) {
      var total = Number(urlParam("total"));
      var correct = Number(urlParam("correct"));
      if (!total) {
         return;   // no lesson finished
      }
      // Count once
      var stamp = "vocanary-recorded-" + window.location.search;
      if (readJSON(sessionStorage, stamp, false)) {
         return;
      }
      writeJSON(sessionStorage, stamp, true);

      user.activity = user.activity || {};
      var day = user.activity[today()] || { lessons: 0, wrong: 0 };
      day.lessons += 1;
      day.wrong += Math.max(0, total - correct);
      user.activity[today()] = day;
      saveUser(user);
   }


   /* Profile */

   // Streak
   function streak(user) {
      var activity = user.activity || {};
      var date = new Date();
      if (!activity[dateKey(date)]) {
         date.setDate(date.getDate() - 1);
      }
      var count = 0;
      while (activity[dateKey(date)]) {
         count += 1;
         date.setDate(date.getDate() - 1);
      }
      return count;
   }

   function initProfile(user) {
      var progress = readJSON(localStorage, PROGRESS_KEY, {});
      var keys = Object.keys(progress);
      var xp = keys.reduce(function (sum, key) { return sum + (progress[key].best || 0); }, 0);
      var todayStats = (user.activity || {})[today()] || { lessons: 0, wrong: 0 };

      // User info
      byId("profile-initial").textContent = user.name.charAt(0).toUpperCase();
      byId("profile-name").textContent = user.name;
      byId("profile-email").textContent = user.email;
      byId("profile-language").textContent = LANGUAGES[user.language] ? LANGUAGES[user.language].name : "-";
      byId("profile-joined").textContent = new Date(user.joined + "T12:00:00")
         .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

      // Stats
      byId("stat-xp").textContent = xp;
      byId("stat-streak").textContent = streak(user);
      byId("stat-lessons").textContent = keys.length;

      // Hearts: 5 per day
      var lost = Math.min(HEARTS_PER_DAY, todayStats.wrong);
      var hearts = byId("stat-hearts").querySelectorAll(".heart");
      Array.prototype.forEach.call(hearts, function (heart, i) {
         heart.className = i < HEARTS_PER_DAY - lost ? "heart" : "heart lost";
      });

      // Daily goal
      var minutes = todayStats.lessons * MINUTES_PER_LESSON;
      var meter = byId("goal-meter");
      meter.max = user.goal;
      meter.value = Math.min(minutes, user.goal);
      byId("goal-text").textContent = minutes >= user.goal
         ? minutes + " of " + user.goal + " minutes today. Goal reached, great work!"
         : minutes + " of " + user.goal + " minutes today. Finish a lesson to get closer!";

      renderProgressTable(progress, keys);
      renderSavedWords(user);
      initSettings(user);
   }

   // Lessons table
   function renderProgressTable(progress, keys) {
      var body = byId("progress-rows");
      if (!keys.length) {
         return;   // keep empty row
      }
      clear(body);
      keys.sort().forEach(function (key) {
         var parts = key.split("-");
         var lang = LANGUAGES[parts[0]] ? LANGUAGES[parts[0]].name : parts[0];
         var p = progress[key];
         var tr = make("tr");
         tr.appendChild(make("td", "", lang + " " + parts[1] + ": " + (LESSON_TITLES[parts[1]] || "")));
         tr.appendChild(make("td", "", (p.best || 0) + " / " + (p.max || 30) + " XP"));
         tr.appendChild(make("td", "", p.total ? p.correct + " / " + p.total : "-"));
         body.appendChild(tr);
      });
   }

   // Saved words
   function renderSavedWords(user) {
      var list = byId("saved-words");
      if (!user.savedWords || !user.savedWords.length) {
         return;   // keep empty line
      }
      clear(list);
      user.savedWords.forEach(function (item) {
         list.appendChild(translationLine(item));
      });
   }

   // Settings
   function initSettings(user) {
      byId("set-name").value = user.name;
      byId("set-language").value = user.language;
      byId("set-goal").value = String(user.goal);

      byId("settings-form").addEventListener("submit", function (event) {
         event.preventDefault();
         var fresh = currentUser();
         fresh.name = byId("set-name").value.trim() || fresh.name;
         fresh.language = byId("set-language").value;
         fresh.goal = Number(byId("set-goal").value) || 10;
         saveUser(fresh);
         showMessage("settings-message", "Settings saved.", "success");
         window.setTimeout(function () { window.location.reload(); }, 700);
      });

      byId("reset-all").addEventListener("click", function () {
         if (!window.confirm("Erase all your lesson scores, streak, hearts and saved words?")) {
            return;
         }
         var fresh = currentUser();
         fresh.activity = {};
         fresh.history = [];
         fresh.savedWords = [];
         saveUser(fresh);
         try {
            localStorage.removeItem(PROGRESS_KEY);
         } catch (e) {
         }
         window.location.reload();
      });
   }


   /* Start */

   function init() {
      var page = pageName();
      initLogoutLinks();

      if (page === "index.html") {
         initSplash();
         return;
      }
      if (page === "register.html") {
         initRegister();
         return;
      }
      if (page === "login.html") {
         initLogin();
         return;
      }

      // Login required
      var user = currentUser();
      if (!user) {
         window.location.replace("login.html");
         return;
      }

      if (page === "home.html") {
         initHome(user);
      } else if (page === "translate.html") {
         initTranslate(user);
      } else if (page === "explore.html") {
         initExplore(user);
      } else if (page === "search.html") {
         initSearch();
      } else if (page === "profile.html") {
         initProfile(user);
      } else if (/-done\.html$/.test(page)) {
         initLessonDone(user);
      }
   }

   if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
   } else {
      init();
   }
}());
