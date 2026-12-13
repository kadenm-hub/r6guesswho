/**
 * R6 Siege: Guess Who? - Multi-Player (Up to 10) & Full-Sentence Tactical AI Engine
 */

const PEER_PREFIX = "r6gw10-";

const state = {
  mode: "online", // 'online' | 'solo'
  role: null, // 'host' | 'guest'
  peer: null,
  roomId: null,
  soundEnabled: true,

  // Host stores connections map: peerId -> DataConnection
  hostConnections: new Map(),
  // Guest stores connection to host
  hostConn: null,

  // Players array (up to 10): [{ id, name, secretId, locked, eliminated, targetId }]
  myId: null,
  myName: "Operator",
  players: [],

  phase: "lobby", // 'lobby' | 'setup' | 'playing' | 'gameover'
  boardSize: 36,
  roster: [],
  eliminatedCardIds: new Set(),

  mySecretId: null,
  myLocked: false,
  turnIndex: 0,
  guessMode: false,

  // Solo AI state
  aiPossibleIds: new Set(),
  aiAskedQuestions: new Set()
};

// DOM References
const dom = {
  soundToggleBtn: document.getElementById("soundToggleBtn"),
  connDot: document.getElementById("connDot"),
  connStatus: document.getElementById("connStatus"),
  roomPill: document.getElementById("roomPill"),
  displayRoomId: document.getElementById("displayRoomId"),

  lobbyView: document.getElementById("lobbyView"),
  gameView: document.getElementById("gameView"),

  playerNameInput: document.getElementById("playerNameInput"),
  boardSizeSelect: document.getElementById("boardSizeSelect"),
  createRoomBtn: document.getElementById("createRoomBtn"),
  hostWaitBox: document.getElementById("hostWaitBox"),
  hostCodeDisplay: document.getElementById("hostCodeDisplay"),
  copyCodeBtn: document.getElementById("copyCodeBtn"),
  playerCountLabel: document.getElementById("playerCountLabel"),
  lobbyPlayerList: document.getElementById("lobbyPlayerList"),
  startMatchBtn: document.getElementById("startMatchBtn"),

  joinCodeInput: document.getElementById("joinCodeInput"),
  joinRoomBtn: document.getElementById("joinRoomBtn"),
  joinError: document.getElementById("joinError"),
  guestWaitBox: document.getElementById("guestWaitBox"),
  guestPlayerList: document.getElementById("guestPlayerList"),

  soloBoardSizeSelect: document.getElementById("soloBoardSizeSelect"),
  soloModeBtn: document.getElementById("soloModeBtn"),

  gameBanner: document.getElementById("gameBanner"),
  phaseTag: document.getElementById("phaseTag"),
  bannerTitle: document.getElementById("bannerTitle"),
  setupActions: document.getElementById("setupActions"),
  playActions: document.getElementById("playActions"),
  randomSecretBtn: document.getElementById("randomSecretBtn"),
  lockSecretBtn: document.getElementById("lockSecretBtn"),
  finalGuessBtn: document.getElementById("finalGuessBtn"),
  endTurnBtn: document.getElementById("endTurnBtn"),

  boardSearchInput: document.getElementById("boardSearchInput"),
  resetEliminatedBtn: document.getElementById("resetEliminatedBtn"),
  operatorGrid: document.getElementById("operatorGrid"),
  remainingCount: document.getElementById("remainingCount"),

  targetBanner: document.getElementById("targetBanner"),
  targetPlayerName: document.getElementById("targetPlayerName"),
  inGameRosterList: document.getElementById("inGameRosterList"),
  secretOpDisplay: document.getElementById("secretOpDisplay"),
  lockStatusBadge: document.getElementById("lockStatusBadge"),

  chatLog: document.getElementById("chatLog"),
  quickReplyBar: document.getElementById("quickReplyBar"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),

  intelModal: document.getElementById("intelModal"),
  intelContent: document.getElementById("intelContent"),
  closeIntelBtn: document.getElementById("closeIntelBtn"),

  endModal: document.getElementById("endModal"),
  endResultBadge: document.getElementById("endResultBadge"),
  endTitle: document.getElementById("endTitle"),
  endSubtitle: document.getElementById("endSubtitle"),
  revealGrid: document.getElementById("revealGrid"),
  rematchBtn: document.getElementById("rematchBtn"),
  backLobbyBtn: document.getElementById("backLobbyBtn"),
  rematchStatus: document.getElementById("rematchStatus")
};

/* ==========================================================================
   WEB AUDIO TACTICAL SOUND EFFECTS
   ========================================================================== */

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq = 520, type = "sine", duration = 0.08, vol = 0.08) {
  if (!state.soundEnabled) return;
  try {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

dom.soundToggleBtn.addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  dom.soundToggleBtn.textContent = state.soundEnabled ? "🔊 SFX ON" : "🔇 SFX OFF";
});

/* ==========================================================================
   HELPERS & ROSTER GENERATION
   ========================================================================== */

function getCallsign() {
  const val = dom.playerNameInput.value.trim();
  return val || `Op_${Math.floor(100 + Math.random() * 900)}`;
}

function generateRoomCode(len = 5) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function getBalancedRoster(size) {
  if (size >= OPERATORS.length) {
    return [...OPERATORS].sort(() => Math.random() - 0.5);
  }
  const half = Math.floor(size / 2);
  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
  const atks = shuffle(OPERATORS.filter((o) => o.side === "Attacker")).slice(0, half);
  const defs = shuffle(OPERATORS.filter((o) => o.side === "Defender")).slice(0, size - half);
  return shuffle([...atks, ...defs]);
}

function getOpById(id) {
  return OPERATORS.find((op) => op.id === id);
}

function getMyPlayerObj() {
  return state.players.find((p) => p.id === state.myId);
}

function getMyTargetPlayer() {
  const me = getMyPlayerObj();
  if (!me || !me.targetId) return null;
  return state.players.find((p) => p.id === me.targetId);
}

function isMyTurn() {
  if (state.phase !== "playing") return false;
  const active = state.players[state.turnIndex];
  return active && active.id === state.myId && !active.eliminated;
}

function setConnectionStatus(text, dotClass) {
  dom.connStatus.textContent = text;
  dom.connDot.className = "status-dot";
  if (dotClass) dom.connDot.classList.add(dotClass);
}

function appendChat(type, text) {
  const div = document.createElement("div");
  div.className = `msg ${type}`;
  div.textContent = text;
  dom.chatLog.appendChild(div);
  dom.chatLog.scrollTop = dom.chatLog.scrollHeight;
}

/* ==========================================================================
   MULTI-PLAYER NETWORKING (HOST-RELAYED STAR MESH FOR UP TO 10 PLAYERS)
   ========================================================================== */

function broadcastFromHost(payload) {
  state.hostConnections.forEach((conn) => {
    if (conn.open) conn.send(payload);
  });
}

function sendToNetwork(payload) {
  if (state.mode !== "online") return;
  if (state.role === "host") {
    handleHostRelay(state.myId, payload);
  } else if (state.hostConn && state.hostConn.open) {
    state.hostConn.send(payload);
  }
}

// Host creates room
dom.createRoomBtn.addEventListener("click", () => {
  dom.createRoomBtn.disabled = true;
  state.mode = "online";
  state.role = "host";
  state.myName = getCallsign();
  state.roomId = generateRoomCode(5);

  setConnectionStatus("CREATING SQUAD ROOM...", "waiting");
  state.peer = new Peer(PEER_PREFIX + state.roomId);

  state.peer.on("open", (id) => {
    state.myId = id;
    state.players = [{ id, name: state.myName, secretId: null, locked: false, eliminated: false, targetId: null }];
    setConnectionStatus("LOBBY OPEN (HOST)", "online");
    dom.roomPill.classList.remove("hidden");
    dom.displayRoomId.textContent = state.roomId;
    dom.hostWaitBox.classList.remove("hidden");
    dom.hostCodeDisplay.textContent = state.roomId;
    updateLobbyPlayerLists();
  });

  state.peer.on("connection", (conn) => {
    conn.on("open", () => {
      if (state.players.length >= 10 || state.phase !== "lobby") {
        conn.send({ type: "REJECT", reason: "Lobby is full (10/10) or match already started." });
        setTimeout(() => conn.close(), 300);
        return;
      }
      state.hostConnections.set(conn.peer, conn);
    });

    conn.on("data", (data) => handleHostRelay(conn.peer, data));

    conn.on("close", () => {
      state.hostConnections.delete(conn.peer);
      const leaving = state.players.find((p) => p.id === conn.peer);
      state.players = state.players.filter((p) => p.id !== conn.peer);
      updateLobbyPlayerLists();
      broadcastFromHost({ type: "LOBBY_SYNC", players: state.players });
      if (leaving && state.phase !== "lobby") {
        appendChat("sys", `⚠️ ${leaving.name} disconnected.`);
        reassignTargetsAfterElimination();
        broadcastFromHost({ type: "STATE_SYNC", players: state.players, turnIndex: state.turnIndex });
        renderInGameRoster();
      }
    });
  });

  state.peer.on("error", (err) => {
    dom.createRoomBtn.disabled = false;
    setConnectionStatus("NETWORK ERROR", "");
    alert("Room creation failed: " + err.type);
  });
});

// Guest joins room
dom.joinRoomBtn.addEventListener("click", () => {
  const code = dom.joinCodeInput.value.trim().toUpperCase();
  if (code.length < 4) {
    dom.joinError.textContent = "Please enter the 5-character Room Code.";
    return;
  }

  dom.joinError.textContent = "";
  dom.joinRoomBtn.disabled = true;
  state.mode = "online";
  state.role = "guest";
  state.myName = getCallsign();
  state.roomId = code;

  setConnectionStatus("CONNECTING...", "waiting");
  state.peer = new Peer();

  state.peer.on("open", (id) => {
    state.myId = id;
    const conn = state.peer.connect(PEER_PREFIX + code, { reliable: true });
    state.hostConn = conn;

    conn.on("open", () => {
      setConnectionStatus("CONNECTED TO SQUAD", "online");
      dom.roomPill.classList.remove("hidden");
      dom.displayRoomId.textContent = state.roomId;
      dom.guestWaitBox.classList.remove("hidden");
      conn.send({ type: "JOIN_REQ", name: state.myName });
    });

    conn.on("data", (data) => handleClientPacket(data));

    conn.on("close", () => {
      setConnectionStatus("HOST DISCONNECTED", "");
      appendChat("sys", "⚠️ Connection to host lost.");
    });
  });

  state.peer.on("error", (err) => {
    dom.joinRoomBtn.disabled = false;
    setConnectionStatus("JOIN FAILED", "");
    dom.joinError.textContent = `Could not connect (${err.type}). Verify the Room Code.`;
  });
});

dom.copyCodeBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(state.roomId);
  dom.copyCodeBtn.textContent = "COPIED!";
  setTimeout(() => (dom.copyCodeBtn.textContent = "COPY"), 1400);
});

dom.roomPill.addEventListener("click", () => {
  if (state.roomId) navigator.clipboard.writeText(state.roomId);
});

function updateLobbyPlayerLists() {
  const count = state.players.length;
  dom.playerCountLabel.textContent = count;
  dom.startMatchBtn.disabled = count < 2;
  dom.startMatchBtn.textContent =
    count < 2 ? "START MATCH (NEED 2+ PLAYERS)" : `START MATCH (${count} PLAYERS)`;

  const html = state.players
    .map((p, idx) => `<li>${idx === 0 ? "👑 " : ""}${p.name}</li>`)
    .join("");
  dom.lobbyPlayerList.innerHTML = html;
  dom.guestPlayerList.innerHTML = html;
}

// Host starts match for all connected players (2 to 10)
dom.startMatchBtn.addEventListener("click", () => {
  if (state.role !== "host" || state.players.length < 2) return;
  const boardSize = parseInt(dom.boardSizeSelect.value, 10);
  const rosterIds = getBalancedRoster(boardSize).map((o) => o.id);

  // Assign circular target ring so every player hunts the next player in the circle
  const shuffledPlayers = [...state.players].sort(() => Math.random() - 0.5);
  shuffledPlayers.forEach((p, idx) => {
    p.secretId = null;
    p.locked = false;
    p.eliminated = false;
    p.targetId = shuffledPlayers[(idx + 1) % shuffledPlayers.length].id;
  });
  state.players = shuffledPlayers;

  const initPayload = {
    type: "MATCH_INIT",
    boardSize,
    rosterIds,
    players: state.players
  };
  broadcastFromHost(initPayload);
  handleClientPacket(initPayload);
});

// Host relays events from any player to all players
function handleHostRelay(senderId, data) {
  switch (data.type) {
    case "JOIN_REQ": {
      state.players.push({
        id: senderId,
        name: data.name.slice(0, 16),
        secretId: null,
        locked: false,
        eliminated: false,
        targetId: null
      });
      playTone(660, "triangle", 0.1);
      updateLobbyPlayerLists();
      broadcastFromHost({ type: "LOBBY_SYNC", players: state.players });
      break;
    }

    case "LOCK_SECRET": {
      const p = state.players.find((x) => x.id === senderId);
      if (p) {
        p.secretId = data.secretId;
        p.locked = true;
      }
      const allLocked = state.players.every((x) => x.locked);
      const syncMsg = {
        type: "LOCK_SYNC",
        players: state.players,
        allLocked,
        turnIndex: Math.floor(Math.random() * state.players.length)
      };
      broadcastFromHost(syncMsg);
      handleClientPacket(syncMsg);
      break;
    }

    case "CHAT": {
      const sender = state.players.find((x) => x.id === senderId);
      const chatPacket = {
        type: "CHAT_BROADCAST",
        senderId,
        senderName: sender ? sender.name : "Player",
        text: data.text,
        isQuestion: data.isQuestion
      };
      broadcastFromHost(chatPacket);
      handleClientPacket(chatPacket);
      break;
    }

    case "END_TURN": {
      advanceTurnIndex();
      const turnPacket = { type: "TURN_SYNC", turnIndex: state.turnIndex };
      broadcastFromHost(turnPacket);
      handleClientPacket(turnPacket);
      break;
    }

    case "FINAL_GUESS": {
      processMultiplayerGuess(senderId, data.guessedId);
      break;
    }
  }
}

function advanceTurnIndex() {
  const total = state.players.length;
  for (let i = 1; i <= total; i++) {
    const next = (state.turnIndex + i) % total;
    if (!state.players[next].eliminated) {
      state.turnIndex = next;
      return;
    }
  }
}

function reassignTargetsAfterElimination() {
  const alive = state.players.filter((p) => !p.eliminated);
  if (alive.length <= 1) return;
  alive.forEach((p, idx) => {
    p.targetId = alive[(idx + 1) % alive.length].id;
  });
}

function processMultiplayerGuess(guesserId, guessedId) {
  const guesser = state.players.find((p) => p.id === guesserId);
  const target = state.players.find((p) => p.id === guesser.targetId);
  if (!guesser || !target) return;

  const isCorrect = target.secretId === guessedId;
  const guessedOp = getOpById(guessedId);

  if (isCorrect) {
    target.eliminated = true;
    const alive = state.players.filter((p) => !p.eliminated);

    if (alive.length === 1) {
      const winPacket = {
        type: "GAME_OVER",
        winnerId: guesser.id,
        winnerName: guesser.name,
        reason: `${guesser.name} deduced ${target.name}'s operator (${guessedOp.name}) and won the match!`,
        players: state.players
      };
      broadcastFromHost(winPacket);
      handleClientPacket(winPacket);
      return;
    } else {
      guesser.targetId = target.targetId;
      advanceTurnIndex();
      const elimPacket = {
        type: "PLAYER_ELIMINATED",
        eliminatedName: target.name,
        guesserName: guesser.name,
        opName: guessedOp.name,
        wasCorrect: true,
        players: state.players,
        turnIndex: state.turnIndex
      };
      broadcastFromHost(elimPacket);
      handleClientPacket(elimPacket);
    }
  } else {
    guesser.eliminated = true;
    reassignTargetsAfterElimination();
    const alive = state.players.filter((p) => !p.eliminated);

    if (alive.length === 1) {
      const lastStanding = alive[0];
      const winPacket = {
        type: "GAME_OVER",
        winnerId: lastStanding.id,
        winnerName: lastStanding.name,
        reason: `${guesser.name} guessed ${guessedOp.name} incorrectly and was eliminated! ${lastStanding.name} is the last operator standing!`,
        players: state.players
      };
      broadcastFromHost(winPacket);
      handleClientPacket(winPacket);
      return;
    } else {
      advanceTurnIndex();
      const elimPacket = {
        type: "PLAYER_ELIMINATED",
        eliminatedName: guesser.name,
        guesserName: guesser.name,
        opName: guessedOp.name,
        wasCorrect: false,
        players: state.players,
        turnIndex: state.turnIndex
      };
      broadcastFromHost(elimPacket);
      handleClientPacket(elimPacket);
    }
  }
}

// Client handles broadcasts from Host
function handleClientPacket(data) {
  switch (data.type) {
    case "REJECT":
      dom.joinError.textContent = data.reason;
      dom.joinRoomBtn.disabled = false;
      break;

    case "LOBBY_SYNC":
      state.players = data.players;
      updateLobbyPlayerLists();
      break;

    case "MATCH_INIT":
      state.boardSize = data.boardSize;
      state.players = data.players;
      startMatchSetup(data.rosterIds);
      break;

    case "LOCK_SYNC":
      state.players = data.players;
      renderInGameRoster();
      if (data.allLocked) {
        state.phase = "playing";
        state.turnIndex = data.turnIndex;
        dom.setupActions.classList.add("hidden");
        dom.playActions.classList.remove("hidden");
        playTone(780, "triangle", 0.15);
        const activePlayer = state.players[state.turnIndex];
        appendChat("sys", `🟢 ALL OPERATORS LOCKED IN! ${activePlayer.name} has the first turn.`);
        updateBannerUI();
        renderInGameRoster();
      }
      break;

    case "CHAT_BROADCAST": {
      const isMe = data.senderId === state.myId;
      appendChat(isMe ? "me" : "opp", `${isMe ? "You" : data.senderName}: ${data.text}`);
      playTone(isMe ? 540 : 440, "sine", 0.06);

      const me = getMyPlayerObj();
      const hunter = state.players.find((p) => p.targetId === state.myId);
      if (data.isQuestion && hunter && hunter.id === data.senderId && !me.eliminated) {
        dom.quickReplyBar.classList.remove("hidden");
      }
      break;
    }

    case "TURN_SYNC":
      state.turnIndex = data.turnIndex;
      dom.quickReplyBar.classList.add("hidden");
      const active = state.players[state.turnIndex];
      appendChat("sys", `➔ Turn passed to ${active.id === state.myId ? "YOU" : active.name}.`);
      updateBannerUI();
      renderInGameRoster();
      break;

    case "PLAYER_ELIMINATED":
      state.players = data.players;
      state.turnIndex = data.turnIndex;
      playTone(220, "sawtooth", 0.25);
      if (data.wasCorrect) {
        appendChat("sys", `🎯 ${data.guesserName} identified ${data.eliminatedName} (${data.opName})! ${data.eliminatedName} is eliminated.`);
      } else {
        appendChat("sys", `💥 ${data.guesserName} guessed ${data.opName} and MISSED! ${data.guesserName} is eliminated.`);
      }
      updateTargetBanner();
      renderInGameRoster();
      updateBannerUI();
      break;

    case "GAME_OVER":
      state.players = data.players;
      showEndGameModal(data.winnerId === state.myId, data.winnerName, data.reason);
      break;
  }
}

/* ==========================================================================
   SOLO MODE & SMART NATURAL-LANGUAGE TACTICAL AI
   ========================================================================== */

dom.soloModeBtn.addEventListener("click", () => {
  state.mode = "solo";
  state.role = "host";
  state.myId = "player_local";
  state.myName = getCallsign();
  state.boardSize = parseInt(dom.soloBoardSizeSelect.value, 10);

  const roster = getBalancedRoster(state.boardSize);
  const aiSecret = roster[Math.floor(Math.random() * roster.length)];

  state.players = [
    { id: "player_local", name: state.myName, secretId: null, locked: false, eliminated: false, targetId: "tactical_ai" },
    { id: "tactical_ai", name: "Tactical AI (Zero)", secretId: aiSecret.id, locked: true, eliminated: false, targetId: "player_local" }
  ];

  state.aiPossibleIds = new Set(roster.map((o) => o.id));
  state.aiAskedQuestions.clear();

  setConnectionStatus("SOLO VS SMART AI", "online");
  startMatchSetup(roster.map((o) => o.id));
});

function evaluateNaturalLanguageQuestion(questionText, op) {
  const q = questionText.toLowerCase().replace(/[?!.,]/g, " ");
  const has = (...words) => words.some((w) => new RegExp(`\\b${w}\\b`, "i").test(q));

  // 1. Side
  if (has("attacker", "attack", "attacking", "offense")) {
    return op.side === "Attacker"
      ? `Yes, my operator is an Attacker on the offensive squad.`
      : `No, my operator is a Defender, not an Attacker.`;
  }
  if (has("defender", "defend", "defending", "defense")) {
    return op.side === "Defender"
      ? `Yes, my operator plays on the Defender side.`
      : `No, my operator is not a Defender—they are an Attacker.`;
  }

  // 2. Gender
  if (has("female", "woman", "girl", "she", "her")) {
    return op.gender === "Female"
      ? `Yes, my operator is female.`
      : `No, my operator is ${op.gender.toLowerCase()}.`;
  }
  if (has("male", "man", "guy", "he", "him", "boy")) {
    return op.gender === "Male"
      ? `Yes, my operator is male.`
      : `No, my operator is ${op.gender.toLowerCase()}.`;
  }

  // 3. Speed & Armor
  if (has("3 speed", "3-speed", "three speed", "fast", "1 armor", "1-armor")) {
    return op.speed === 3
      ? `Yes, my operator is a fast 3-Speed, 1-Armor operator.`
      : `No, my operator is not 3-Speed; they have a ${op.speed}-Speed, ${op.armor}-Armor rating.`;
  }
  if (has("2 speed", "2-speed", "two speed", "medium", "2 armor", "2-armor")) {
    return op.speed === 2
      ? `Yes, my operator has a balanced 2-Speed, 2-Armor rating.`
      : `No, my operator is ${op.speed}-Speed and ${op.armor}-Armor.`;
  }
  if (has("1 speed", "1-speed", "one speed", "heavy", "slow", "3 armor", "3-armor")) {
    return op.speed === 1
      ? `Yes, my operator is a heavy 1-Speed, 3-Armor operator.`
      : `No, my operator is ${op.speed}-Speed rather than a 1-Speed heavy.`;
  }

  // 4. Headgear & Appearance
  if (has("helmet", "headgear", "visor")) {
    return op.headgear === "Helmet"
      ? `Yes, my operator wears a tactical helmet.`
      : `No, my operator does not wear a helmet—their headgear category is ${op.headgear}.`;
  }
  if (has("mask", "balaclava", "face cover", "gas mask")) {
    return op.headgear === "Mask/Balaclava"
      ? `Yes, my operator wears a mask or balaclava covering their face.`
      : `No, they aren't wearing a mask or balaclava.`;
  }
  if (has("hat", "cap", "beret", "beanie", "hood")) {
    return op.headgear === "Hat/Cap"
      ? `Yes, my operator wears a hat or cap.`
      : `No, my operator does not wear a hat or cap.`;
  }
  if (has("glasses", "goggles", "eyewear", "sunglasses")) {
    return op.headgear === "Glasses/Goggles"
      ? `Yes, my operator wears distinctive glasses or goggles.`
      : `No, eyewear is not their primary headgear feature.`;
  }
  if (has("bare head", "no hat", "no helmet", "uncovered", "hair")) {
    return op.headgear === "Bare Head"
      ? `Yes, my operator has an uncovered head with no helmet, hat, or mask.`
      : `No, my operator wears headgear (${op.headgear}).`;
  }
  if (has("beard", "mustache", "facial hair")) {
    return op.facialHair
      ? `Yes, my operator has visible facial hair.`
      : `No, my operator does not have facial hair.`;
  }

  // 5. Gadget Role
  if (has("shield")) {
    return op.gadgetType === "Shield"
      ? `Yes, my operator uses a ballistic or tactical shield (${op.gadgetName}).`
      : `No, my operator does not carry a shield gadget.`;
  }
  if (has("breach", "breaching", "hard breach", "soft breach", "wall")) {
    return op.gadgetType === "Breach"
      ? `Yes, my operator's primary role is breaching.`
      : `No, my operator is not a dedicated breacher.`;
  }
  if (has("intel", "trap", "camera", "drone", "mine", "scan", "track")) {
    return op.gadgetType === "Intel/Trap"
      ? `Yes, my operator specializes in intel gathering or traps.`
      : `No, their gadget is not classified under Intel or Traps.`;
  }
  if (has("anti gadget", "anti-gadget", "emp", "jammer", "denial", "destroy")) {
    return op.gadgetType === "Anti-Gadget"
      ? `Yes, my operator specializes in denying or destroying enemy gadgets.`
      : `No, they are not an Anti-Gadget specialist.`;
  }
  if (has("support", "heal", "healing", "armor pack", "stim")) {
    return op.gadgetType === "Support/Heal"
      ? `Yes, my operator provides team support, healing, or reinforcement.`
      : `No, my operator is not a Support or Healing specialist.`;
  }

  // 6. Regions & Specific Countries
  const countryMap = [
    ["usa", "america", "united states"],
    ["uk", "britain", "british", "england", "scotland"],
    ["france", "french"],
    ["germany", "german"],
    ["russia", "russian"],
    ["canada", "canadian"],
    ["japan", "japanese"],
    ["brazil", "brazilian"],
    ["spain", "spanish"],
    ["korea", "south korea", "korean"],
    ["italy", "italian"],
    ["poland", "polish"],
    ["australia", "australian"],
    ["hong kong"]
  ];
  for (const aliases of countryMap) {
    if (aliases.some((a) => has(a))) {
      const match = aliases.some((a) => op.origin.toLowerCase().includes(a));
      return match
        ? `Yes, my operator originates from ${op.origin}.`
        : `No, my operator is not from there.`;
    }
  }

  if (has("europe", "european")) {
    return op.region === "Europe"
      ? `Yes, my operator hails from Europe (${op.origin}).`
      : `No, my operator is not from Europe.`;
  }
  if (has("north america", "american")) {
    return op.region === "North America"
      ? `Yes, my operator is from North America (${op.origin}).`
      : `No, my operator is not from North America.`;
  }
  if (has("asia", "asian")) {
    return op.region === "Asia"
      ? `Yes, my operator comes from Asia (${op.origin}).`
      : `No, my operator is not from Asia.`;
  }
  if (has("south america", "latin")) {
    return op.region === "South America"
      ? `Yes, my operator is from South America (${op.origin}).`
      : `No, my operator is not from South America.`;
  }

  // 7. CTU Check
  if (op.ctu.toLowerCase().split(" ").some((part) => part.length > 2 && has(part))) {
    return `Yes, my operator serves in ${op.ctu}.`;
  }

  // 8. First Letter Check
  const letterMatch = q.match(/(?:start|starts|begin|begins)\s+with\s+([a-z])/i);
  if (letterMatch) {
    const letter = letterMatch[1].toUpperCase();
    const starts = op.name.toUpperCase().startsWith(letter);
    return starts
      ? `Yes, my operator's codename starts with the letter "${letter}".`
      : `No, my operator's name does not begin with "${letter}".`;
  }

  return `I couldn't verify that specific detail from tactical files. Try asking about their Side (Attacker/Defender), Speed (1/2/3), Gender, Headgear (Helmet, Mask, Hat, Glasses), Gadget Role (Breach, Intel/Trap, Shield, Anti-Gadget, Support), or Region/Country!`;
}

function executeSmartAITurn() {
  const candidates = [...state.aiPossibleIds].map((id) => getOpById(id));

  if (candidates.length <= 2) {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    appendChat("opp", `Tactical AI: "Intel is conclusive. My final accusation is ${pick.name.toUpperCase()}!"`);
    const isRight = pick.id === state.mySecretId;
    showEndGameModal(
      !isRight,
      isRight ? "Tactical AI (Zero)" : state.myName,
      isRight
        ? `Tactical AI deduced your secret operator (${pick.name}) in record time!`
        : `Tactical AI guessed ${pick.name} and missed! You win!`
    );
    return;
  }

  const questionBank = [
    { id: "atk", text: "Is your operator an Attacker?", test: (o) => o.side === "Attacker" },
    { id: "fem", text: "Is your operator female?", test: (o) => o.gender === "Female" },
    { id: "spd3", text: "Is your operator a 3-Speed?", test: (o) => o.speed === 3 },
    { id: "spd2", text: "Is your operator a 2-Speed?", test: (o) => o.speed === 2 },
    { id: "spd1", text: "Is your operator a 1-Speed heavy?", test: (o) => o.speed === 1 },
    { id: "helm", text: "Does your operator wear a helmet?", test: (o) => o.headgear === "Helmet" },
    { id: "mask", text: "Does your operator wear a mask or balaclava?", test: (o) => o.headgear === "Mask/Balaclava" },
    { id: "hat", text: "Does your operator wear a hat or cap?", test: (o) => o.headgear === "Hat/Cap" },
    { id: "bare", text: "Does your operator have a bare/uncovered head?", test: (o) => o.headgear === "Bare Head" },
    { id: "intel", text: "Is their gadget Intel or Trap based?", test: (o) => o.gadgetType === "Intel/Trap" },
    { id: "breach", text: "Is your operator a Breacher?", test: (o) => o.gadgetType === "Breach" },
    { id: "anti", text: "Is your operator an Anti-Gadget specialist?", test: (o) => o.gadgetType === "Anti-Gadget" },
    { id: "eu", text: "Is your operator from Europe?", test: (o) => o.region === "Europe" },
    { id: "na", text: "Is your operator from North America?", test: (o) => o.region === "North America" },
    { id: "asia", text: "Is your operator from Asia?", test: (o) => o.region === "Asia" },
    { id: "beard", text: "Does your operator have facial hair?", test: (o) => o.facialHair === true }
  ];

  let bestQ = null;
  let bestScore = Infinity;

  for (const q of questionBank) {
    if (state.aiAskedQuestions.has(q.id)) continue;
    const yesCount = candidates.filter(q.test).length;
    if (yesCount === 0 || yesCount === candidates.length) continue;
    const diffFromHalf = Math.abs(candidates.length / 2 - yesCount);
    if (diffFromHalf < bestScore) {
      bestScore = diffFromHalf;
      bestQ = q;
    }
  }

  if (!bestQ) {
    const pick = candidates[0];
    appendChat("opp", `Tactical AI: "Eliminating remaining variables... I accuse ${pick.name.toUpperCase()}!"`);
    const isRight = pick.id === state.mySecretId;
    showEndGameModal(!isRight, isRight ? "Tactical AI" : state.myName, `AI guessed ${pick.name}.`);
    return;
  }

  state.aiAskedQuestions.add(bestQ.id);
  const myOp = getOpById(state.mySecretId);
  const truth = bestQ.test(myOp);

  appendChat("opp", `Tactical AI: "${bestQ.text}"`);
  playTone(460, "sine", 0.08);

  setTimeout(() => {
    const answerSentence = evaluateNaturalLanguageQuestion(bestQ.text, myOp);
    appendChat("me", `${state.myName} (Auto-Intel): ${answerSentence}`);

    candidates.forEach((c) => {
      if (bestQ.test(c) !== truth) {
        state.aiPossibleIds.delete(c.id);
      }
    });

    state.turnIndex = 0;
    updateBannerUI();
    renderInGameRoster();
  }, 850);
}

/* ==========================================================================
   MATCH SETUP, BOARD UI & INTERACTIONS
   ========================================================================== */

function startMatchSetup(rosterIds) {
  state.phase = "setup";
  state.roster = rosterIds.map((id) => getOpById(id));
  state.eliminatedCardIds.clear();
  state.mySecretId = null;
  state.myLocked = false;
  state.guessMode = false;

  dom.lobbyView.classList.add("hidden");
  dom.gameView.classList.remove("hidden");
  dom.endModal.classList.add("hidden");
  dom.rematchStatus.classList.add("hidden");
  dom.rematchBtn.disabled = false;

  dom.setupActions.classList.remove("hidden");
  dom.playActions.classList.add("hidden");
  dom.lockSecretBtn.disabled = true;
  dom.randomSecretBtn.disabled = false;
  dom.chatLog.innerHTML = "";
  dom.quickReplyBar.classList.add("hidden");
  dom.lockStatusBadge.textContent = "UNLOCKED";
  dom.lockStatusBadge.className = "badge badge-wait";
  dom.secretOpDisplay.innerHTML = `<div class="empty-secret">Click any operator on the board to pick your secret identity</div>`;

  if (state.roster.length >= 60) {
    dom.operatorGrid.classList.add("dense-72");
  } else {
    dom.operatorGrid.classList.remove("dense-72");
  }

  updateTargetBanner();
  renderInGameRoster();
  updateBannerUI();
  renderBoard();

  appendChat("sys", `Roster deployed (${state.roster.length} operators). Select your secret operator and click Lock In!`);
}

function updateTargetBanner() {
  const target = getMyTargetPlayer();
  if (target && state.players.length > 1) {
    dom.targetBanner.classList.remove("hidden");
    dom.targetPlayerName.textContent = target.name.toUpperCase();
  } else {
    dom.targetBanner.classList.add("hidden");
  }
}

function renderInGameRoster() {
  dom.inGameRosterList.innerHTML = state.players
    .map((p, idx) => {
      const isTurn = state.phase === "playing" && idx === state.turnIndex && !p.eliminated;
      const statusIcon = p.eliminated ? "💀" : p.locked ? "✅" : "⏳";
      return `<li class="${isTurn ? "active-turn" : ""} ${p.eliminated ? "eliminated-player" : ""}">
        ${statusIcon} <strong>${p.name}</strong>
      </li>`;
    })
    .join("");
}

function renderBoard() {
  dom.operatorGrid.innerHTML = "";
  const activeFilter = document.querySelector(".filter-chip.active")?.dataset.filter || "all";
  const searchTerm = dom.boardSearchInput.value.trim().toLowerCase();

  state.roster.forEach((op) => {
    const card = document.createElement("div");
    card.className = "op-card";
    if (state.eliminatedCardIds.has(op.id)) card.classList.add("eliminated");
    if (state.mySecretId === op.id) card.classList.add("selected-secret");
    if (state.guessMode && !state.eliminatedCardIds.has(op.id)) card.classList.add("guess-target");

    let matchesFilter = true;
    if (activeFilter === "Attacker" && op.side !== "Attacker") matchesFilter = false;
    if (activeFilter === "Defender" && op.side !== "Defender") matchesFilter = false;
    if (activeFilter === "speed-3" && op.speed !== 3) matchesFilter = false;
    if (activeFilter === "speed-1" && op.speed !== 1) matchesFilter = false;
    if (activeFilter === "female" && op.gender !== "Female") matchesFilter = false;

    if (searchTerm) {
      const hay = `${op.name} ${op.ctu} ${op.origin} ${op.headgear} ${op.gadgetType}`.toLowerCase();
      if (!hay.includes(searchTerm)) matchesFilter = false;
    }

    if (!matchesFilter) card.classList.add("dimmed-filter");

    card.innerHTML = `
      <div class="op-side-bar ${op.side}"></div>
      <div class="op-visual">
        <span class="op-ctu-badge">${op.ctu}</span>
        <button class="inspect-btn" title="Inspect Intel">i</button>
        <img src="${op.cdnImage}" onerror="this.onerror=null;this.src='${op.fallbackImage}';" alt="${op.name}" loading="lazy" />
      </div>
      <div class="op-footer">
        <div class="op-name">${op.name}</div>
        <div class="op-meta">${op.side.slice(0, 3).toUpperCase()} • ${op.speed}S/${op.armor}A</div>
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (e.target.closest(".inspect-btn")) {
        openIntelModal(op);
        return;
      }
      handleCardClick(op);
    });

    card.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      openIntelModal(op);
    });

    dom.operatorGrid.appendChild(card);
  });

  const remaining = state.roster.length - state.eliminatedCardIds.size;
  dom.remainingCount.textContent = `${remaining}/${state.roster.length} ACTIVE`;
}

function handleCardClick(op) {
  playTone(620, "sine", 0.04, 0.05);

  if (state.phase === "setup") {
    if (state.myLocked) return;
    selectSecretOperator(op);
    return;
  }

  if (state.phase === "playing") {
    if (state.guessMode) {
      executeFinalGuess(op);
      return;
    }
    if (state.eliminatedCardIds.has(op.id)) {
      state.eliminatedCardIds.delete(op.id);
    } else {
      state.eliminatedCardIds.add(op.id);
    }
    renderBoard();
  }
}

function selectSecretOperator(op) {
  state.mySecretId = op.id;
  dom.lockSecretBtn.disabled = false;
  dom.secretOpDisplay.innerHTML = `
    <img src="${op.cdnImage}" onerror="this.onerror=null;this.src='${op.fallbackImage}';" alt="${op.name}" />
    <div class="secret-details">
      <h4>${op.name}</h4>
      <p>${op.side} • ${op.ctu}<br/>${op.speed} Speed / ${op.armor} Armor • ${op.headgear}</p>
    </div>
  `;
  renderBoard();
}

dom.randomSecretBtn.addEventListener("click", () => {
  if (state.myLocked) return;
  const pick = state.roster[Math.floor(Math.random() * state.roster.length)];
  selectSecretOperator(pick);
});

dom.lockSecretBtn.addEventListener("click", () => {
  if (!state.mySecretId || state.myLocked) return;
  state.myLocked = true;
  dom.lockSecretBtn.disabled = true;
  dom.randomSecretBtn.disabled = true;
  dom.lockStatusBadge.textContent = "LOCKED IN";
  dom.lockStatusBadge.className = "badge badge-ready";
  playTone(740, "triangle", 0.12);

  if (state.mode === "solo") {
    state.players[0].secretId = state.mySecretId;
    state.players[0].locked = true;
    state.phase = "playing";
    state.turnIndex = 0;
    dom.setupActions.classList.add("hidden");
    dom.playActions.classList.remove("hidden");
    appendChat("sys", `🟢 Match Live! Ask Tactical AI any question about their operator.`);
    updateBannerUI();
    renderInGameRoster();
  } else {
    sendToNetwork({ type: "LOCK_SECRET", secretId: state.mySecretId });
    appendChat("sys", `You locked in ${getOpById(state.mySecretId).name}. Waiting for squad...`);
    updateBannerUI();
  }
});

function updateBannerUI() {
  dom.gameBanner.classList.remove("guess-mode");
  const me = getMyPlayerObj();

  if (me && me.eliminated) {
    dom.phaseTag.textContent = "SPECTATING";
    dom.bannerTitle.textContent = "YOU HAVE BEEN ELIMINATED — WATCHING REMAINING OPERATORS";
    dom.endTurnBtn.disabled = true;
    dom.finalGuessBtn.disabled = true;
    return;
  }

  if (state.phase === "setup") {
    dom.phaseTag.textContent = "SETUP PHASE";
    dom.bannerTitle.textContent = state.myLocked
      ? "WAITING FOR OTHER PLAYERS TO LOCK IN..."
      : "SELECT YOUR SECRET OPERATOR";
    return;
  }

  if (state.guessMode) {
    dom.gameBanner.classList.add("guess-mode");
    dom.phaseTag.textContent = "FINAL ACCUSATION";
    dom.bannerTitle.textContent = `CLICK THE OPERATOR YOU BELIEVE ${getMyTargetPlayer()?.name.toUpperCase()} CHOSE!`;
    dom.finalGuessBtn.textContent = "CANCEL GUESS";
    return;
  }

  const myTurn = isMyTurn();
  const activePlayer = state.players[state.turnIndex];
  const target = getMyTargetPlayer();

  dom.finalGuessBtn.textContent = "🎯 MAKE FINAL GUESS";
  dom.phaseTag.textContent = myTurn ? "YOUR TURN" : `${activePlayer?.name.toUpperCase()}'S TURN`;
  dom.bannerTitle.textContent = myTurn
    ? `ASK ${target?.name.toUpperCase()} A QUESTION OR MAKE YOUR FINAL GUESS`
    : `WAITING FOR ${activePlayer?.name.toUpperCase()} TO COMPLETE THEIR TURN`;

  dom.endTurnBtn.disabled = !myTurn;
  dom.finalGuessBtn.disabled = !myTurn;
}

/* ==========================================================================
   COMMS, FINAL GUESS & MODALS
   ========================================================================== */

dom.chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = dom.chatInput.value.trim();
  if (!text) return;
  dom.chatInput.value = "";
  submitChatMessage(text, true);
});

document.querySelectorAll(".ask-chip").forEach((chip) => {
  chip.addEventListener("click", () => submitChatMessage(chip.dataset.q, true));
});

document.querySelectorAll(".quick-reply-bar button").forEach((btn) => {
  btn.addEventListener("click", () => {
    submitChatMessage(btn.dataset.reply, false);
    dom.quickReplyBar.classList.add("hidden");
  });
});

function submitChatMessage(text, isQuestion) {
  if (state.mode === "solo") {
    appendChat("me", `${state.myName}: ${text}`);
    const aiOp = getOpById(state.players[1].secretId);
    setTimeout(() => {
      const reply = evaluateNaturalLanguageQuestion(text, aiOp);
      appendChat("opp", `Tactical AI: "${reply}"`);
      playTone(480, "sine", 0.08);
    }, 450);
  } else {
    sendToNetwork({ type: "CHAT", text, isQuestion });
  }
}

dom.endTurnBtn.addEventListener("click", () => {
  if (!isMyTurn()) return;
  state.guessMode = false;

  if (state.mode === "solo") {
    state.turnIndex = 1;
    updateBannerUI();
    renderInGameRoster();
    setTimeout(executeSmartAITurn, 700);
  } else {
    sendToNetwork({ type: "END_TURN" });
  }
});

dom.finalGuessBtn.addEventListener("click", () => {
  if (!isMyTurn()) return;
  state.guessMode = !state.guessMode;
  updateBannerUI();
  renderBoard();
});

function executeFinalGuess(guessedOp) {
  state.guessMode = false;

  if (state.mode === "solo") {
    const aiOp = getOpById(state.players[1].secretId);
    const won = guessedOp.id === aiOp.id;
    showEndGameModal(
      won,
      won ? state.myName : "Tactical AI (Zero)",
      won
        ? `Spot on! You correctly identified ${aiOp.name}!`
        : `Incorrect! You accused ${guessedOp.name}, but Tactical AI was ${aiOp.name}.`
    );
  } else {
    sendToNetwork({ type: "FINAL_GUESS", guessedId: guessedOp.id });
  }
}

function showEndGameModal(didIWin, winnerName, reasonText) {
  state.phase = "gameover";
  playTone(didIWin ? 880 : 180, "triangle", 0.35);

  dom.endResultBadge.textContent = didIWin ? "VICTORY" : "DEFEAT";
  dom.endResultBadge.className = didIWin ? "result-banner" : "result-banner defeat";
  dom.endTitle.textContent = `WINNER: ${winnerName.toUpperCase()}`;
  dom.endSubtitle.textContent = reasonText;

  dom.revealGrid.innerHTML = state.players
    .map((p) => {
      const op = getOpById(p.secretId) || state.roster[0];
      return `
        <div class="reveal-box">
          <small>${p.name.toUpperCase()}</small>
          <img src="${op.cdnImage}" onerror="this.onerror=null;this.src='${op.fallbackImage}';" alt="${op.name}" style="width:64px;height:64px;margin:0.4rem auto;display:block;" />
          <strong>${op.name}</strong>
        </div>
      `;
    })
    .join("");

  if (state.mode === "online" && state.role !== "host") {
    dom.rematchBtn.classList.add("hidden");
    dom.rematchStatus.classList.remove("hidden");
    dom.rematchStatus.textContent = "Waiting for Host to launch next round...";
  } else {
    dom.rematchBtn.classList.remove("hidden");
  }

  dom.endModal.classList.remove("hidden");
}

dom.rematchBtn.addEventListener("click", () => {
  if (state.mode === "solo") {
    dom.soloModeBtn.click();
  } else if (state.role === "host") {
    dom.startMatchBtn.click();
  }
});

dom.backLobbyBtn.addEventListener("click", () => location.reload());

// Filters & Search
document.querySelectorAll(".filter-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    renderBoard();
  });
});

dom.boardSearchInput.addEventListener("input", () => renderBoard());

dom.resetEliminatedBtn.addEventListener("click", () => {
  state.eliminatedCardIds.clear();
  renderBoard();
});

// Intel Modal
function openIntelModal(op) {
  dom.intelContent.innerHTML = `
    <div style="display:flex;align-items:center;gap:1rem;">
      <img src="${op.cdnImage}" onerror="this.onerror=null;this.src='${op.fallbackImage}';" alt="${op.name}" style="width:74px;height:74px;" />
      <div>
        <span style="color:var(--accent-gold);font-size:0.75rem;font-weight:800;">${op.side.toUpperCase()} // ${op.ctu}</span>
        <h2 style="text-transform:uppercase;">${op.name}</h2>
        <p style="color:var(--text-muted);font-size:0.82rem;">Gadget: ${op.gadgetName}</p>
      </div>
    </div>
    <div class="intel-grid">
      <div class="intel-item"><span>Speed / Armor</span><strong>${op.speed} Speed / ${op.armor} Armor</strong></div>
      <div class="intel-item"><span>Gender</span><strong>${op.gender}</strong></div>
      <div class="intel-item"><span>Headgear</span><strong>${op.headgear}</strong></div>
      <div class="intel-item"><span>Origin</span><strong>${op.origin} (${op.region})</strong></div>
      <div class="intel-item"><span>CTU / Squad</span><strong>${op.ctu}</strong></div>
      <div class="intel-item"><span>Gadget Role</span><strong>${op.gadgetType}</strong></div>
    </div>
  `;
  dom.intelModal.classList.remove("hidden");
}

dom.closeIntelBtn.addEventListener("click", () => dom.intelModal.classList.add("hidden"));
dom.intelModal.addEventListener("click", (e) => {
  if (e.target === dom.intelModal) dom.intelModal.classList.add("hidden");
});
