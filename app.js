// ---------- STORAGE HELPERS ----------
const load = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k) || d); }
  catch { return JSON.parse(d); }
};
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const html = (id, content) => document.getElementById(id).innerHTML = content;

// ---------- ADMIN / LOGIN ----------
function isAdmin() {
  return localStorage.getItem("adminLogged") === "1";
}
function getAdminPass() {
  return localStorage.getItem("adminPass") || null;
}
function setAdminPass(pass) {
  localStorage.setItem("adminPass", pass);
  localStorage.setItem("adminLogged","1");
}
function adminLogout() {
  localStorage.removeItem("adminLogged");
  go("players");
}

// ---------- NAVIGATION ----------
function go(page) {
  const pages = {
    players: screenPlayers,
    games: screenGames,
    wins: screenWins,
    ranking: screenRanking,
    history: screenHistory,
    admin: screenAdmin
  };
  pages[page]();
}

// ---------- SCREEN: ADMIN ----------
function screenAdmin() {
  const pass = getAdminPass();
  if (!pass) {
    html("content", `
      <h2>Configurar senha do administrador</h2>
      <p>Defina a senha para proteger as funções de admin.</p>
      <input id="adminNewPass" type="password" placeholder="Nova senha">
      <button onclick="handleSetAdminPass()">Salvar senha</button>
    `);
  } else if (!isAdmin()) {
    html("content", `
      <h2>Login do administrador</h2>
      <input id="adminLoginPass" type="password" placeholder="Senha">
      <button onclick="handleAdminLogin()">Entrar</button>
    `);
  } else {
    html("content", `
      <h2>Admin logado</h2>
      <p>Você pode usar: Criar jogo, Registrar vitórias, Excluir jogadores, Editar/Excluir jogos, Limpar histórico.</p>
      <button class="red" onclick="adminLogout()">Sair</button>
    `);
  }
}
function handleSetAdminPass() {
  const p = document.getElementById("adminNewPass").value.trim();
  if (!p) return alert("Digite uma senha");
  setAdminPass(p);
  alert("Senha salva. Você já está logado como admin.");
  screenAdmin();
}
function handleAdminLogin() {
  const p = document.getElementById("adminLoginPass").value;
  const real = getAdminPass();
  if (p === real) {
    localStorage.setItem("adminLogged","1");
    alert("Login efetuado");
    screenAdmin();
  } else {
    alert("Senha incorreta");
  }
}

// ---------- PLAYERS ----------
function screenPlayers() {
  const players = load("players","[]");
  const list = players.map(p => `
    <div>
      ${p}
      ${isAdmin() ? `<button class="red" onclick="deletePlayer('${p}')">Excluir</button>` : ""}
    </div>
  `).join("");

  html("content", `
    <h2>Jogadores</h2>
    ${isAdmin() ? `
    <input id="newP" placeholder="Novo jogador">
    <button onclick="addPlayer()">Adicionar</button>
    ` : `<p><i>Para adicionar ou excluir jogadores, faça login como admin.</i></p>`}
    <h3>Lista:</h3>
    ${list || "<i>Nenhum jogador cadastrado.</i>"}
  `);
}
function addPlayer() {
  if (!isAdmin()) return alert("Somente o admin pode adicionar jogadores.");
  let name = document.getElementById("newP").value.trim();
  if (!name) return;
  let players = load("players","[]");
  if (!players.includes(name)) players.push(name);
  save("players",players);
  screenPlayers();
}
function deletePlayer(name) {
  if (!isAdmin()) return alert("Somente o admin pode excluir jogadores.");
  if (!confirm("Excluir jogador " + name + "?")) return;
  let players = load("players","[]").filter(p => p !== name);
  save("players",players);
  let games = load("games","[]");
  games.forEach(g => {
    g.players = g.players.filter(x => x !== name);
    if (g.wins[name]) delete g.wins[name];
  });
  save("games",games);
  screenPlayers();
}

// ---------- CREATE GAME ----------
function screenGames() {
  const players = load("players","[]");
  if (!isAdmin()) {
    html("content", `<h2>Criar Jogo</h2><p>Somente o admin pode criar jogos.</p>`);
    return;
  }
  const checks = players.map(p => `<div><input type="checkbox" value="${p}"> ${p}</div>`).join("");
  html("content", `
    <h2>Novo Jogo</h2>
    Data: <input type="date" id="gdate"><br>
    Partidas (rodadas): <input type="number" id="gpart" value="1" min="1"><br>
    <h3>Jogadores</h3>
    ${checks || "<i>Cadastre jogadores primeiro.</i>"}
    <button onclick="createGame()">Criar jogo</button>
    <pre id="gmsg"></pre>
  `);
}
function createGame() {
  if (!isAdmin()) return alert("Somente o admin pode criar jogos.");
  const date = document.getElementById("gdate").value;
  const rounds = parseInt(document.getElementById("gpart").value);
  const players = [...document.querySelectorAll("input[type=checkbox]:checked")].map(c => c.value);
  if (!date || players.length === 0 || !rounds) {
    document.getElementById("gmsg").textContent = "Preencha data, partidas e selecione ao menos 1 jogador.";
    return;
  }
  let games = load("games","[]");
  games.push({ id: games.length+1, date, rounds, players, wins: {} });
  save("games",games);
  document.getElementById("gmsg").textContent = "Jogo criado com sucesso!";
}

// ---------- REGISTER WINS ----------
function screenWins() {
  if (!isAdmin()) {
    html("content", `<h2>Vitórias</h2><p>Somente o admin pode registrar vitórias.</p>`);
    return;
  }
  const games = load("games","[]");
  const options = games.map(g => `<option value="${g.id}">#${g.id} - ${g.date} (${g.rounds} partidas)</option>`).join("");
  html("content", `
    <h2>Registrar Vitórias</h2>
    Jogo: 
    <select id="wid">${options || "<option value=''>Nenhum jogo</option>"}</select><br>
    Vencedor: <input id="wwin" placeholder="Nome exato do jogador"><br>
    Qtde de vitórias: <input id="wcount" type="number" value="1" min="1"><br>
    <button onclick="addWin()">Registrar</button>
    <pre id="wmsg"></pre>
  `);
}
function addWin() {
  if (!isAdmin()) return alert("Somente o admin pode registrar vitórias.");
  const id = parseInt(document.getElementById("wid").value);
  const winner = document.getElementById("wwin").value.trim();
  const count = parseInt(document.getElementById("wcount").value);
  let games = load("games","[]");
  let g = games.find(x => x.id === id);
  if (!g) return html("wmsg","Jogo não existe");
  if (!g.players.includes(winner)) return html("wmsg","Jogador não está no jogo");
  g.wins[winner] = (g.wins[winner] || 0) + count;
  save("games",games);
  html("wmsg","Vitórias registradas!");
}

// ---------- RANKING OF TRIBES ----------
const TRIBES = [
  { min: 0, max: 10, name: "Rúben" },
  { min: 11, max: 18, name: "Simeão" },
  { min: 19, max: 26, name: "Levi" },
  { min: 27, max: 34, name: "Judá" },
  { min: 35, max: 42, name: "Dã" },
  { min: 43, max: 50, name: "Naftali" },
  { min: 51, max: 60, name: "Gade" },
  { min: 61, max: 70, name: "Aser" },
  { min: 71, max: 80, name: "Issacar" },
  { min: 81, max: 90, name: "Zebulom" },
  { min: 91, max: 100, name: "José" },
  { min: 101, max: 99999, name: "Benjamim" }
];
const getTribe = wins => TRIBES.find(t => wins >= t.min && wins <= t.max).name;

function screenRanking() {
  const players = load("players","[]");
  const games = load("games","[]");
  let stats = {};
  players.forEach(p => stats[p] = { wins: 0, played: 0 });
  games.forEach(g => {
    g.players.forEach(p => { if (stats[p]) stats[p].played += g.rounds; });
    for (let w in g.wins) {
      if (stats[w]) stats[w].wins += g.wins[w];
    }
  });
  let ranking = players.map(p => ({
    player: p,
    wins: stats[p].wins,
    played: stats[p].played,
    tribe: getTribe(stats[p].wins)
  })).sort((a,b)=> b.wins - a.wins);
  html("content", `
    <h2>Ranking das 12 Tribos</h2>
    <pre>${JSON.stringify(ranking,null,2)}</pre>
  `);
}

// ---------- HISTORY WITH TABS ----------
function screenHistory() {
  const games = load("games","[]");
  if (games.length === 0) {
    html("content", `
      <h2>Histórico</h2>
      <p><i>Nenhum jogo registrado ainda.</i></p>
    `);
    return;
  }
  html("content", `
    <h2>Histórico</h2>
    <div class="tab-buttons">
      <button onclick="renderHistoryByGame()">Por jogo</button>
      <button onclick="renderHistoryByMonth()">Por mês</button>
      <button onclick="renderHistoryByPlayer()">Por jogador</button>
    </div>
    <div id="historyArea"></div>
  `);
  renderHistoryByGame();
}
function renderHistoryByGame() {
  const games = load("games","[]");
  const content = games.map(g => {
    const winsText = Object.keys(g.wins).length
      ? JSON.stringify(g.wins)
      : "Nenhuma vitória registrada ainda";
    return `
      <div class="game-card">
        <strong>Jogo #${g.id}</strong> — Data: ${g.date} — Partidas: ${g.rounds}<br>
        Jogadores: ${g.players.join(", ") || "Nenhum"}<br>
        Vitórias: ${winsText}<br>
        ${isAdmin() ? `
          <button class="secondary" onclick="editGame(${g.id})">Editar</button>
          <button class="red" onclick="deleteGame(${g.id})">Excluir</button>
        ` : ""}
      </div>
    `;
  }).join("");
  document.getElementById("historyArea").innerHTML = `
    ${isAdmin() ? `<button class="red" onclick="clearHistory()">Limpar todo o histórico</button>` : ""}
    ${content}
  `;
}
function renderHistoryByMonth() {
  const games = load("games","[]");
  let groups = {};
  games.forEach(g => {
    const month = (g.date || "").slice(0,7) || "Sem data";
    if (!groups[month]) groups[month] = [];
    groups[month].push(g);
  });
  let out = "";
  for (let m in groups) {
    out += `<h3>${m}</h3>`;
    groups[m].forEach(g => {
      out += `<div class="game-card">
        Jogo #${g.id} — ${g.date} — Partidas: ${g.rounds}<br>
        Jogadores: ${g.players.join(", ") || "Nenhum"}
      </div>`;
    });
  }
  document.getElementById("historyArea").innerHTML = out;
}
function renderHistoryByPlayer() {
  const players = load("players","[]");
  const games = load("games","[]");
  if (players.length === 0) {
    document.getElementById("historyArea").innerHTML = "<p>Sem jogadores.</p>";
    return;
  }
  let select = `
    Jogador:
    <select id="historyPlayerSelect" onchange="updateHistoryForPlayer()">
      ${players.map(p=>`<option value="${p}">${p}</option>`).join("")}
    </select>
    <div id="historyPlayerArea"></div>
  `;
  document.getElementById("historyArea").innerHTML = select;
  updateHistoryForPlayer();
}
function updateHistoryForPlayer() {
  const player = document.getElementById("historyPlayerSelect").value;
  const games = load("games","[]");
  let related = games.filter(g => g.players.includes(player));
  let out = related.map(g => {
    const wins = g.wins[player] || 0;
    return `<div class="game-card">
      Jogo #${g.id} — ${g.date} — Partidas: ${g.rounds}<br>
      Vitórias de ${player}: ${wins}
    </div>`;
  }).join("");
  document.getElementById("historyPlayerArea").innerHTML = out || "<p>Nenhum jogo encontrado para este jogador.</p>";
}

// ---------- EDIT / DELETE GAMES ----------
function deleteGame(id) {
  if (!isAdmin()) return alert("Somente o admin pode excluir jogos.");
  if (!confirm("Excluir o jogo #" + id + "?")) return;
  let games = load("games","[]").filter(g => g.id !== id);
  save("games",games);
  renderHistoryByGame();
}
function editGame(id) {
  if (!isAdmin()) return alert("Somente o admin pode editar jogos.");
  let games = load("games","[]");
  let g = games.find(x => x.id === id);
  if (!g) return;
  const newDate = prompt("Nova data (AAAA-MM-DD):", g.date);
  if (!newDate) return;
  const newRounds = parseInt(prompt("Novo número de partidas:", g.rounds));
  if (!newRounds || newRounds < 1) return alert("Número inválido de partidas.");
  const newPlayersStr = prompt("Jogadores (separados por vírgula):", g.players.join(", "));
  const newPlayers = newPlayersStr.split(",").map(x=>x.trim()).filter(x=>x);
  g.date = newDate;
  g.rounds = newRounds;
  g.players = newPlayers;
  for (let name in g.wins) {
    if (!newPlayers.includes(name)) delete g.wins[name];
  }
  save("games",games);
  renderHistoryByGame();
}
function clearHistory() {
  if (!isAdmin()) return alert("Somente o admin pode limpar o histórico.");
  if (!confirm("Apagar TODOS os jogos?")) return;
  localStorage.removeItem("games");
  screenHistory();
}
