/* Flashback Arcade — catalog page */
(function () {
  "use strict";

  var grid = document.getElementById("grid");
  var genresList = document.getElementById("genres");
  var searchInput = document.getElementById("search");
  var countEl = document.getElementById("count");
  var emptyEl = document.getElementById("empty");
  var errorEl = document.getElementById("load-error");
  var resetBtn = document.getElementById("reset");
  var randomBtn = document.getElementById("random");

  var games = [];
  var state = { query: "", genre: "Все" };

  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function matches(game, query) {
    if (!query) return true;
    var hay = [game.title, game.genre, game.author, game.year].join(" ").toLowerCase();
    return query
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every(function (word) { return hay.indexOf(word) !== -1; });
  }

  function filteredGames() {
    return games.filter(function (g) {
      return (state.genre === "Все" || g.genre === state.genre) && matches(g, state.query);
    });
  }

  function makeCover(game) {
    if (game.cover) {
      var img = document.createElement("img");
      img.className = "card-cover";
      img.src = game.cover;
      img.alt = game.title;
      img.loading = "lazy";
      img.decoding = "async";
      return img;
    }

    var fallback = document.createElement("div");
    fallback.className = "card-cover is-empty";
    fallback.style.setProperty("--c1", game.colors[0]);
    fallback.style.setProperty("--c2", game.colors[1]);
    fallback.textContent = game.title.charAt(0);
    return fallback;
  }

  function makeCard(game) {
    var card = document.createElement("a");
    card.className = "card";
    card.href = "play.html?id=" + encodeURIComponent(game.id);

    card.appendChild(makeCover(game));

    var info = document.createElement("div");
    info.className = "card-info";

    var title = document.createElement("h3");
    title.textContent = game.title;
    info.appendChild(title);

    var sub = document.createElement("p");
    sub.className = "card-sub";
    sub.textContent = [game.year, game.genre].filter(Boolean).join(" · ");
    info.appendChild(sub);

    if (game.description) {
      var desc = document.createElement("p");
      desc.className = "card-desc";
      desc.textContent = game.description;
      info.appendChild(desc);
    }

    card.appendChild(info);
    return card;
  }

  function renderGenres() {
    var counts = {};
    games.forEach(function (g) {
      counts[g.genre] = (counts[g.genre] || 0) + 1;
    });
    var genres = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b, "ru");
    });

    genresList.innerHTML = "";
    ["Все"].concat(genres).forEach(function (genre) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "genre-btn" + (state.genre === genre ? " is-active" : "");
      btn.setAttribute("aria-pressed", state.genre === genre ? "true" : "false");

      var label = document.createElement("span");
      label.textContent = genre === "Все" ? "Все игры" : genre;
      btn.appendChild(label);

      var num = document.createElement("span");
      num.className = "n";
      num.textContent = genre === "Все" ? games.length : counts[genre];
      btn.appendChild(num);

      btn.addEventListener("click", function () {
        state.genre = genre;
        renderGenres();
        render();
      });

      li.appendChild(btn);
      genresList.appendChild(li);
    });
  }

  function render() {
    var list = filteredGames();

    grid.innerHTML = "";
    var frag = document.createDocumentFragment();
    list.forEach(function (g) { frag.appendChild(makeCard(g)); });
    grid.appendChild(frag);

    countEl.textContent = "Найдено: " + list.length + " " + plural(list.length, "игра", "игры", "игр");
    emptyEl.hidden = list.length !== 0;
    grid.hidden = list.length === 0;
  }

  function bind() {
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value.trim();
      render();
    });

    resetBtn.addEventListener("click", function () {
      searchInput.value = "";
      state.query = "";
      state.genre = "Все";
      renderGenres();
      render();
    });

    randomBtn.addEventListener("click", function () {
      if (!games.length) return;
      var game = games[Math.floor(Math.random() * games.length)];
      location.href = "play.html?id=" + encodeURIComponent(game.id);
    });
  }

  fetch("games/games.json")
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      games = Array.isArray(data.games) ? data.games : [];
      bind();
      renderGenres();
      render();
    })
    .catch(function (err) {
      console.error("Не удалось загрузить games.json:", err);
      document.querySelector(".side").hidden = true;
      document.querySelector(".toolbar").hidden = true;
      document.querySelector(".page-head").hidden = true;
      errorEl.hidden = false;
    });
})();
