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
  var resetBtn2 = document.getElementById("reset2");
  var randomBtn = document.getElementById("random");
  var featuredEl = document.getElementById("featured");
  var popularEl = document.getElementById("popular");

  var POPULAR_IDS = [
    "pvz-flash", "super-mario-63", "happy-wheels", "age-of-war",
    "bloons-td-4", "papa-s-pizzeria", "fireboy-and-watergirl",
    "the-impossible-quiz", "duck-life", "kingdom-rush"
  ];

  var games = [];
  var state = { query: "", genre: "Все" };

  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function playUrl(game) {
    return "play.html?id=" + encodeURIComponent(game.id);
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
    fallback.textContent = game.icon || game.title.charAt(0);
    return fallback;
  }

  function makeCard(game) {
    var card = document.createElement("a");
    card.className = "card";
    card.href = playUrl(game);

    var thumb = document.createElement("div");
    thumb.className = "card-thumb";
    thumb.appendChild(makeCover(game));
    card.appendChild(thumb);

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

  function renderFeatured() {
    if (!featuredEl) return;
    var game = games.filter(function (g) { return g.featured; })[0] || games[0];
    if (!game) return;

    featuredEl.innerHTML = "";

    var link = document.createElement("a");
    link.href = playUrl(game);
    link.className = "feat-shot";
    link.appendChild(makeCover(game));
    featuredEl.appendChild(link);

    var title = document.createElement("h3");
    title.textContent = game.title;
    featuredEl.appendChild(title);

    var desc = document.createElement("p");
    desc.className = "feat-desc";
    desc.textContent = game.description || "";
    featuredEl.appendChild(desc);

    var btn = document.createElement("a");
    btn.href = playUrl(game);
    btn.className = "btn-blue btn-block";
    btn.textContent = "Играть!";
    featuredEl.appendChild(btn);
  }

  function renderPopular() {
    if (!popularEl) return;
    popularEl.innerHTML = "";
    var picks = POPULAR_IDS.map(function (id) {
      return games.filter(function (g) { return g.id === id; })[0];
    }).filter(Boolean);

    if (picks.length < 8) {
      var rest = games.filter(function (g) { return picks.indexOf(g) === -1; });
      picks = picks.concat(rest).slice(0, 9);
    }

    picks.slice(0, 9).forEach(function (game) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = playUrl(game);
      a.textContent = game.title;
      li.appendChild(a);
      popularEl.appendChild(li);
    });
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
      btn.textContent = genre === "Все" ? "Все игры" : genre;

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

    var isFiltered = state.genre !== "Все" || !!state.query;
    resetBtn.hidden = !isFiltered;
  }

  function resetFilters() {
    searchInput.value = "";
    state.query = "";
    state.genre = "Все";
    renderGenres();
    render();
  }

  function bind() {
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value.trim();
      render();
    });

    resetBtn.addEventListener("click", resetFilters);
    resetBtn2.addEventListener("click", resetFilters);

    randomBtn.addEventListener("click", function () {
      if (!games.length) return;
      var game = games[Math.floor(Math.random() * games.length)];
      location.href = playUrl(game);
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
      renderFeatured();
      renderPopular();
      renderGenres();
      render();
    })
    .catch(function (err) {
      console.error("Не удалось загрузить games.json:", err);
      document.querySelector(".side").hidden = true;
      document.querySelector(".toolbar").hidden = true;
      document.querySelector(".panel-lead").hidden = true;
      errorEl.hidden = false;
    });
})();
