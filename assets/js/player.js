/* Flashback Arcade — game player page */
(function () {
  "use strict";

  var stage = document.getElementById("stage");
  var loader = document.getElementById("loader");
  var loaderText = document.getElementById("loader-text");
  var titleEl = document.getElementById("g-title");
  var metaEl = document.getElementById("g-meta");
  var coverEl = document.getElementById("g-cover");
  var hintEl = document.getElementById("hint");
  var reloadBtn = document.getElementById("btn-reload");
  var fsBtn = document.getElementById("btn-fullscreen");
  var notFound = document.getElementById("not-found");

  var currentGame = null;
  var loaderTimer = null;

  function showLoader(text) {
    clearTimeout(loaderTimer);
    loader.classList.remove("is-hidden", "is-error");
    loaderText.textContent = text || "Загрузка игры…";
  }

  function hideLoader() {
    clearTimeout(loaderTimer);
    loader.classList.add("is-hidden");
  }

  function failLoader(text) {
    clearTimeout(loaderTimer);
    loader.classList.remove("is-hidden");
    loader.classList.add("is-error");
    loaderText.textContent = text;
  }

  function clearStage() {
    Array.prototype.slice.call(stage.children).forEach(function (child) {
      if (child !== loader) child.remove();
    });
  }

  function mountIframe(game) {
    var frame = document.createElement("iframe");
    frame.src = game.entry;
    frame.title = game.title;
    frame.setAttribute("allow", "autoplay; fullscreen; gamepad; clipboard-write");
    frame.setAttribute("allowfullscreen", "");
    frame.addEventListener("load", hideLoader);
    stage.appendChild(frame);
    loaderTimer = setTimeout(hideLoader, 12000);
  }

  function mountSwf(game) {
    var RP = window.RufflePlayer;
    if (!RP || typeof RP.newest !== "function") {
      failLoader("Ruffle не загрузился. Проверь подключение и обнови страницу.");
      return;
    }

    var player;
    try {
      player = RP.newest().createPlayer();
    } catch (err) {
      console.error(err);
      failLoader("Не удалось запустить Ruffle в этом браузере.");
      return;
    }

    player.style.width = "100%";
    player.style.height = "100%";

    player.addEventListener("loadedmetadata", hideLoader);
    player.addEventListener("loadeddata", hideLoader);
    player.addEventListener("error", function (event) {
      console.error("Ruffle error:", event);
      failLoader("Игра не запустилась. Попробуй обновить страницу.");
    });

    stage.appendChild(player);

    try {
      player.load({ url: game.entry, autoplay: "auto" });
    } catch (err) {
      console.error(err);
      failLoader("Ошибка запуска игры.");
      return;
    }

    // Some games never fire a load event, so hide the spinner anyway.
    loaderTimer = setTimeout(hideLoader, 20000);
  }

  function mount() {
    if (!currentGame) return;
    clearStage();
    showLoader("Загрузка игры…");

    if (currentGame.type === "html") {
      mountIframe(currentGame);
      hintEl.textContent = "Plants vs. Zombies открывается как отдельная страница. Нажми «Во весь экран», чтобы играть крупнее.";
    } else {
      mountSwf(currentGame);
      hintEl.textContent = "Нажми на игру, чтобы включить звук и управление. Кнопка «Заново» перезапускает игру.";
    }
  }

  function toggleFullscreen() {
    var el = stage;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(function () {});
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  }

  function init() {
    var params = new URLSearchParams(location.search);
    var id = params.get("id") || params.get("game") || "";

    document.addEventListener("fullscreenchange", function () {
      fsBtn.textContent = document.fullscreenElement ? "Выйти" : "Во весь экран";
    });

    reloadBtn.addEventListener("click", mount);
    fsBtn.addEventListener("click", toggleFullscreen);

    fetch("games/games.json")
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        var games = Array.isArray(data.games) ? data.games : [];
        currentGame = games.filter(function (g) { return g.id === id; })[0] || null;

        if (!currentGame) {
          document.querySelector(".player-bar").hidden = true;
          document.querySelector(".stage-wrap").hidden = true;
          notFound.hidden = false;
          return;
        }

        var g = currentGame;
        document.title = g.title + (g.year ? " (" + g.year + ")" : "") + " — Flashback Arcade";
        titleEl.textContent = g.title;
        metaEl.textContent = [g.genre, g.author, g.year].filter(Boolean).join(" · ");
        if (g.cover) {
          coverEl.src = g.cover;
          coverEl.alt = "";
          coverEl.hidden = false;
        }
        mount();
      })
      .catch(function (err) {
        console.error("Не удалось загрузить games.json:", err);
        failLoader("Не удалось загрузить список игр. Открой сайт через локальный сервер (python -m http.server 8000).");
      });
  }

  init();
})();
