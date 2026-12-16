(function () {
   "use strict";

   // localStorage key for saved progress, e.g. {"spanish-1": {best: 25, max: 30, ...}}
   var STORE_KEY = "vocanary-progress";

   var COURSES = {
      spanish: { name: "Spanish", lessons: 3, maxXP: 90 },
      french:  { name: "French",  lessons: 3, maxXP: 90 }
   };


   // saving/loading progress in the storage
   function loadProgress() {
      try {
         return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
      } catch (e) {
         return {};
      }
   }

   function saveProgress(progress) {
      try {
         localStorage.setItem(STORE_KEY, JSON.stringify(progress));
      } catch (e) {
      }
   }

   // spanish-lesson2-done.html -> { lang: "spanish", num: 2, key: "spanish-2" }
   function lessonFromUrl(url) {
      var match = /(spanish|french)-lesson(\d+)/.exec(url || "");
      if (!match) {
         return null;
      }
      return { lang: match[1], num: Number(match[2]), key: match[1] + "-" + match[2] };
   }

   // Sum of best XP for one language (or all languages if lang is empty)
   function totalXP(progress, lang) {
      var sum = 0;
      Object.keys(progress).forEach(function (key) {
         if (!lang || key.indexOf(lang + "-") === 0) {
            sum += progress[key].best || 0;
         }
      });
      return sum;
   }

   function lessonsDone(progress, lang) {
      return Object.keys(progress).filter(function (key) {
         return key.indexOf(lang + "-") === 0;
      }).length;
   }

   // Creates an element with an optional class and text
   function make(tag, className, text) {
      var el = document.createElement(tag);
      if (className) {
         el.className = className;
      }
      if (text !== undefined) {
         el.textContent = text;
      }
      return el;
   }

   function initTopbar() {
      var menu = document.querySelector(".menu");
      if (menu) {
         var item = make("li", "xp-badge-item");
         var badge = make("span", "xp-badge", "★ " + totalXP(loadProgress()) + " XP");
         badge.title = "Total XP you have earned";
         item.appendChild(badge);
         menu.appendChild(item);
      }

      // Touch screens have no hover. First tap opens the menu instead of following the link
      var dropdown = document.querySelector(".dropdown");
      if (!dropdown) {
         return;
      }
      var toggle = dropdown.querySelector("a");
      toggle.setAttribute("aria-haspopup", "true");
      toggle.setAttribute("aria-expanded", "false");

      toggle.addEventListener("click", function (event) {
         var noHover = window.matchMedia && window.matchMedia("(hover: none)").matches;
         if (noHover && !dropdown.classList.contains("open")) {
            event.preventDefault();
            dropdown.classList.add("open");
            toggle.setAttribute("aria-expanded", "true");
         }
      });

      function closeMenu() {
         dropdown.classList.remove("open");
         toggle.setAttribute("aria-expanded", "false");
      }

      document.addEventListener("click", function (event) {
         if (!dropdown.contains(event.target)) {
            closeMenu();
         }
      });
      document.addEventListener("keydown", function (event) {
         if (event.key === "Escape") {
            closeMenu();
         }
      });
   }

   // Lesson quiz

   // Multiple choice (<details class="choice">). Only the first pick earns XP.
   function makeChoiceItem(question, onChange) {
      var choices = question.querySelectorAll("details.choice");
      var right = question.querySelector("details.right");
      var rightFeedback = right ? right.querySelector(".feedback") : null;
      var originalFeedback = rightFeedback ? rightFeedback.innerHTML : "";

      var item = { correct: false, firstTry: true, revealed: false };

      Array.prototype.forEach.call(choices, function (choice) {
         choice.querySelector("summary").addEventListener("click", function (event) {
            // Solved already, or this answer is open: block the toggle
            if (item.correct || choice.open) {
               event.preventDefault();
               return;
            }
            if (choice.classList.contains("right")) {
               item.correct = true;
               question.classList.add("answered");
               // Swap the "+5 XP" text for a no-XP message
               if (!item.firstTry && rightFeedback) {
                  rightFeedback.innerHTML = originalFeedback.replace(
                     /\+\s*\d+\s*XP/, "(No XP this time: only your first pick counts.)");
               }
            } else {
               item.firstTry = false;
            }
            onChange();
         });
      });

      item.isCorrect = function () { return item.correct; };
      item.earns = function () { return item.correct && item.firstTry && !item.revealed ? 1 : 0; };
      item.reveal = function () { if (!item.correct) { item.revealed = true; } };
      item.reset = function () {
         item.correct = false;
         item.firstTry = true;
         item.revealed = false;
         question.classList.remove("answered");
         Array.prototype.forEach.call(choices, function (choice) { choice.open = false; });
         if (rightFeedback) {
            rightFeedback.innerHTML = originalFeedback;
         }
      };
      return item;
   }

   function makeBlankItem(input, onChange) {
      var item = { revealed: false };

      input.addEventListener("input", onChange);

      item.isCorrect = function () {
         return input.value.trim() !== "" && input.validity.valid;
      };
      item.earns = function () { return item.isCorrect() && !item.revealed ? 1 : 0; };
      item.reveal = function () { if (!item.isCorrect()) { item.revealed = true; } };
      item.reset = function () { item.revealed = false; };
      return item;
   }

   // Reads "Hola = Hello" lines from a section's answer key into { Hola: "Hello" }
   function readAnswerKey(section) {
      var answers = {};
      var order = [];
      section.querySelectorAll(".answer-key li").forEach(function (li) {
         var wordEl = li.querySelector(".word");
         if (!wordEl) {
            return;
         }
         var word = wordEl.textContent.trim();
         var meaning = li.textContent.replace(wordEl.textContent, "").replace(/^\s*=\s*/, "").trim();
         answers[word] = meaning;
         order.push(meaning);
      });
      return { byWord: answers, inOrder: order };
   }

   // Checked on every change, first pick earns XP.
   function makeMatchItem(select, index, key, onChange) {
      var label = document.querySelector('label[for="' + select.id + '"]');
      var word = label ? label.textContent.trim() : "";
      // Find the answer by word, fall back to the key's order
      var answer = key.byWord[word] !== undefined ? key.byWord[word] : key.inOrder[index];
      var row = select.closest("tr") || select.parentNode;

      var feedback = make("span", "match-fb");
      feedback.setAttribute("aria-live", "polite");
      select.parentNode.appendChild(feedback);

      var item = { correct: false, tries: 0, revealed: false };

      select.addEventListener("change", function () {
         if (select.value === "") {
            return;
         }
         item.tries += 1;
         if (select.value === answer) {
            item.correct = true;
            // confirming answer
            select.disabled = true;
            row.classList.remove("match-wrong");
            row.classList.add("match-right");
            feedback.textContent = "✔ Correct!";
         } else {
            row.classList.remove("match-right");
            row.classList.add("match-wrong");
            feedback.textContent = "✘ Not quite, try again.";
         }
         onChange();
      });

      item.isCorrect = function () { return item.correct; };
      item.earns = function () { return item.correct && item.tries === 1 && !item.revealed ? 1 : 0; };
      item.reveal = function () { if (!item.correct) { item.revealed = true; } };
      item.reset = function () {
         item.correct = false;
         item.tries = 0;
         item.revealed = false;
         select.disabled = false;
         row.classList.remove("match-right", "match-wrong");
         feedback.textContent = "";
      };
      return item;
   }

   // Builds the live "x of y correct" bar in the lesson header
   function makeQuizProgress() {
      var box = make("div", "progress quiz-progress");
      var text = make("p", "progress-text");
      var label = make("span");
      var xp = make("strong");
      text.appendChild(label);
      text.appendChild(document.createTextNode(" "));
      text.appendChild(xp);
      var track = make("div", "progress-track");
      var fill = make("div", "progress-fill");
      fill.style.width = "0%";
      track.appendChild(fill);
      box.appendChild(text);
      box.appendChild(track);

      var spot = document.querySelector(".lesson-header .progress-label");
      if (spot) {
         spot.parentNode.insertBefore(box, spot.nextSibling);
      }
      return { box: box, label: label, xp: xp, fill: fill };
   }

   // Sets up the whole quiz on a lesson page
   function initLesson(form) {
      var lesson = lessonFromUrl(form.getAttribute("action"));
      var items = [];
      var maxXP = 0;

      var bar = makeQuizProgress();
      var status = make("p", "quiz-status");
      status.setAttribute("aria-live", "polite");
      var finishBar = form.querySelector(".finish-bar");
      if (finishBar) {
         finishBar.insertBefore(status, finishBar.querySelector("input"));
      }

      // Counts correct items and adds up the XP they earned
      function results() {
         var correct = 0;
         var xp = 0;
         items.forEach(function (item) {
            if (item.isCorrect()) {
               correct += 1;
            }
            xp += item.xp * item.earns();
         });
         return { correct: correct, total: items.length, xp: Math.round(xp) };
      }

      // Refreshes the progress bar and status text after every answer
      function update() {
         var r = results();
         var percent = r.total ? Math.round((r.correct / r.total) * 100) : 0;
         bar.label.textContent = "Quiz: " + r.correct + " of " + r.total + " correct";
         bar.xp.textContent = r.xp + " / " + maxXP + " XP";
         bar.fill.style.width = percent + "%";
         bar.box.classList.toggle("done", r.correct === r.total);

         if (r.correct === r.total) {
            status.textContent = "Everything is right! You earned " + r.xp + " of " + maxXP + " XP.";
         } else {
            status.textContent = r.correct + " of " + r.total + " correct so far · " +
               r.xp + " of " + maxXP + " XP";
         }
      }

      // The part's "+10 XP" label is split evenly between its items.
      form.querySelectorAll("section").forEach(function (section) {
         var xpLabel = section.querySelector("h2 .xp");
         var partXP = xpLabel ? parseInt(xpLabel.textContent.replace(/\D/g, ""), 10) || 0 : 0;
         var partItems = [];

         section.querySelectorAll(".question").forEach(function (question) {
            partItems.push(makeChoiceItem(question, update));
         });
         section.querySelectorAll("input.blank").forEach(function (input) {
            partItems.push(makeBlankItem(input, update));
         });
         var selects = section.querySelectorAll("select");
         if (selects.length) {
            var key = readAnswerKey(section);
            selects.forEach(function (select, index) {
               partItems.push(makeMatchItem(select, index, key, update));
            });
            var table = section.querySelector("table");
            if (table) {
               section.insertBefore(make("p", "instructions",
                  "Pick a meaning for each word: green means right, red means try again. " +
                  "Only your first pick earns XP."), table);
            }
         }

         if (!partItems.length) {
            return;
         }
         maxXP += partXP;
         partItems.forEach(function (item) {
            item.xp = partXP / partItems.length;
            items.push(item);
         });

         if (section.querySelector(".question")) {
            var instructions = section.querySelector(".instructions");
            if (instructions) {
               instructions.appendChild(document.createTextNode(" Only your first pick earns XP."));
            }
         }

         // Opening an answer key
         section.querySelectorAll(".answer-key").forEach(function (answerKey) {
            var summary = answerKey.querySelector("summary");
            if (summary) {
               summary.appendChild(make("span", "key-note", " (no XP for answers you haven't got yet)"));
            }
            answerKey.addEventListener("toggle", function () {
               if (answerKey.open) {
                  partItems.forEach(function (item) { item.reveal(); });
                  update();
               }
            });
         });
      });

      // Start over
      form.addEventListener("reset", function () {
         items.forEach(function (item) { item.reset(); });
         form.querySelectorAll(".answer-key").forEach(function (answerKey) { answerKey.open = false; });
         setTimeout(update, 0);
      });

      // Finish lesson
      form.addEventListener("submit", function (event) {
         event.preventDefault();
         var r = results();
         var left = r.total - r.correct;
         if (left > 0 && !window.confirm("You still have " + left + " question" +
               (left === 1 ? "" : "s") + " to get right. Finish the lesson anyway?")) {
            return;
         }

         if (lesson) {
            var progress = loadProgress();
            var before = progress[lesson.key] || {};
            progress[lesson.key] = {
               best: Math.max(before.best || 0, r.xp),
               last: r.xp,
               max: maxXP,
               correct: r.correct,
               total: r.total
            };
            saveProgress(progress);
         }

         window.location.href = form.getAttribute("action") +
            "?xp=" + r.xp + "&max=" + maxXP + "&correct=" + r.correct + "&total=" + r.total;
      });

      update();
   }

   // Browsers without CSS scroll-driven animations
   function initScrollFallback() {
      var bar = document.querySelector(".scroll-progress");
      if (!bar || (window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"))) {
         return;
      }
      var fill = bar.querySelector(".scroll-progress-fill");
      bar.classList.add("js-scroll");

      function onScroll() {
         var max = document.documentElement.scrollHeight - window.innerHeight;
         var amount = max > 0 ? Math.min(window.scrollY / max, 1) : 1;
         fill.style.transform = "scaleX(" + amount + ")";
         fill.style.backgroundColor = amount >= 0.99 ? "#2e8b57" : (amount >= 0.85 ? "#f6c445" : "#1f6f78");
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      onScroll();
   }


   // Changes the value of a stat box by its label (e.g. "XP earned")
   function setStat(label, value) {
      var stats = document.querySelectorAll(".stat");
      for (var i = 0; i < stats.length; i++) {
         var strong = stats[i].querySelector("strong");
         if (strong && strong.textContent.trim().toLowerCase() === label.toLowerCase()) {
            stats[i].querySelector("span").textContent = value;
            return true;
         }
      }
      return false;
   }

   function addStat(label, value) {
      var box = document.querySelector(".stats");
      if (!box || setStat(label, value)) {
         return;
      }
      var stat = make("div", "stat");
      stat.appendChild(make("strong", "", label));
      stat.appendChild(make("span", "", value));
      box.appendChild(stat);
   }

   // Shows the real score, read from the URL (or saved progress as a backup)
   function initCelebration(card) {
      var lesson = lessonFromUrl(window.location.pathname);
      var params = new URLSearchParams(window.location.search);
      var progress = loadProgress();
      var saved = lesson ? progress[lesson.key] : null;

      var xp = params.has("xp") ? Number(params.get("xp")) : (saved ? saved.last : null);
      var max = params.has("max") ? Number(params.get("max")) : (saved ? saved.max : null);
      var correct = params.has("correct") ? params.get("correct") : (saved ? saved.correct : null);
      var total = params.has("total") ? params.get("total") : (saved ? saved.total : null);

      // Last lesson of a course
      if (card.classList.contains("course-done") && lesson) {
         var course = COURSES[lesson.lang];
         setStat("XP earned", "+" + totalXP(progress, lesson.lang));
         setStat("Lessons", lessonsDone(progress, lesson.lang) + " / " + course.lessons);
      } else if (xp !== null && !isNaN(xp)) {
         setStat("XP earned", "+" + xp);
      }
      if (correct !== null && total !== null) {
         addStat("Correct", correct + " / " + total);
      }
      if (xp !== null && max && xp === max) {
         var cheer = card.querySelector(".cheer");
         if (cheer) {
            cheer.parentNode.insertBefore(make("p", "perfect", "Perfect score! Every answer right on the first try."), cheer.nextSibling);
         }
      }

      initCountdown(card);
   }

   // 8-second countdown to the next lesson, with a "Stay here" button to stop it.
   function initCountdown(card) {
      var text = card.querySelector(".countdown-text");
      var fill = card.querySelector(".countdown-fill");
      var next = card.querySelector(".btn-big");
      if (!text || !fill || !next) {
         return;
      }

      var seconds = 8;
      function showTime() {
         text.textContent = "Next lesson starts in " + seconds + " second" + (seconds === 1 ? "" : "s") + "...";
      }
      showTime();

      var timer = setInterval(function () {
         seconds -= 1;
         if (seconds <= 0) {
            clearInterval(timer);
            window.location.href = next.getAttribute("href");
            return;
         }
         showTime();
      }, 1000);

      var stay = make("button", "btn btn-secondary btn-stay", "Stay here");
      stay.type = "button";
      stay.addEventListener("click", function () {
         clearInterval(timer);
         fill.style.animationPlayState = "paused";
         text.textContent = "Countdown stopped. Go on whenever you're ready.";
         stay.remove();
      });
      var wrap = make("p");
      wrap.appendChild(stay);
      var track = card.querySelector(".countdown-track");
      track.parentNode.insertBefore(wrap, track.nextSibling);
   }

   // Course pages
   function initCourse(list) {
      var progress = loadProgress();
      var lang = null;
      var foundNext = false;

      list.querySelectorAll(".lesson-row").forEach(function (row) {
         var link = row.querySelector("a.btn");
         var lesson = link ? lessonFromUrl(link.getAttribute("href")) : null;
         if (!lesson) {
            return;
         }
         lang = lesson.lang;
         var saved = progress[lesson.key];
         var info = row.querySelector(".info p");

         if (saved) {
            row.classList.add("completed");
            if (info) {
               info.appendChild(make("span", "lesson-status",
                  " · ✔ Done · best " + saved.best + " / " + (saved.max || 30) + " XP"));
            }
            link.textContent = "Practice again";
            link.classList.add("btn-secondary");
         } else if (!foundNext) {
            foundNext = true;
            if (lessonsDone(progress, lesson.lang) > 0) {
               link.textContent = "Continue";
            }
         }
      });

      if (!lang) {
         return;
      }
      var course = COURSES[lang];
      var header = document.querySelector(".course-header p");
      if (header) {
         header.appendChild(make("span", "course-xp",
            " · You: " + totalXP(progress, lang) + " / " + course.maxXP + " XP"));
      }

      if (lessonsDone(progress, lang) > 0) {
         var reset = make("button", "btn btn-secondary", "Reset my " + course.name + " progress");
         reset.type = "button";
         reset.addEventListener("click", function () {
            if (!window.confirm("Erase your saved " + course.name + " progress and XP?")) {
               return;
            }
            var all = loadProgress();
            Object.keys(all).forEach(function (key) {
               if (key.indexOf(lang + "-") === 0) {
                  delete all[key];
               }
            });
            saveProgress(all);
            window.location.reload();
         });
         var wrap = make("p", "reset-progress");
         wrap.appendChild(reset);
         list.parentNode.appendChild(wrap);
      }
   }

   // Home page
   function initHome(cards) {
      var progress = loadProgress();
      cards.forEach(function (card) {
         var link = card.querySelector("a.btn");
         var lang = link ? link.getAttribute("href").replace(".html", "") : "";
         var course = COURSES[lang];
         if (!course) {
            return;
         }
         var done = lessonsDone(progress, lang);
         if (done === 0) {
            return;
         }
         card.insertBefore(make("p", "card-progress",
            "✔ " + done + " of " + course.lessons + " lessons · " +
            totalXP(progress, lang) + " XP"), link);
         link.textContent = (done >= course.lessons ? "Review " : "Continue ") + course.name;
      });
   }

   // Start it all
   initTopbar();

   var quizForm = document.querySelector("form[action*='-done.html']");
   if (quizForm) {
      initLesson(quizForm);
      initScrollFallback();
   }

   var celebrate = document.querySelector(".celebrate");
   if (celebrate) {
      initCelebration(celebrate);
   }

   var lessonList = document.querySelector(".lesson-list");
   if (lessonList) {
      initCourse(lessonList);
   }

   var languageCards = document.querySelectorAll(".language-card");
   if (languageCards.length) {
      initHome(languageCards);
   }
})();
