/**
 * Complete Rainbow Six Siege Operator Roster (73 Operators)
 * - Attempts to load official operator portrait icons from the open r6operators CDN.
 * - Automatically falls back to a bespoke CTU-colored tactical SVG emblem on error or offline mode.
 */

const CTU_COLORS = {
  "FBI SWAT": "#d97706",
  "SAS": "#be123c",
  "GSG 9": "#eab308",
  "GIGN": "#2563eb",
  "Spetsnaz": "#dc2626",
  "JTF2": "#0284c7",
  "Navy SEALs": "#ca8a04",
  "BOPE": "#16a34a",
  "SAT": "#991b1b",
  "GEO": "#4f46e5",
  "SDU": "#ea580c",
  "GROM": "#0d9488",
  "707th SMB": "#475569",
  "CBRN": "#eab308",
  "GIS": "#1d4ed8",
  "GSUTR": "#0369a1",
  "GIGR": "#b45309",
  "SASR": "#c2410c",
  "Jaeger Corps": "#15803d",
  "Secret Service": "#334155",
  "FES": "#4338ca",
  "NIGHTHAVEN": "#0891b2",
  "REU": "#7c3aed",
  "ITF": "#059669",
  "APCA": "#b91c1c",
  "SFG": "#65a30d",
  "GDA": "#9333ea",
  "Viperstrike": "#2563eb",
  "Ghosteyes": "#4f46e5",
  "Wolfguard": "#0284c7",
  "Redhammer": "#dc2626",
  "ROS": "#0d9488",
  "Keres Legion": "#991b1b"
};

function createFallbackBadgeSVG(op) {
  const ctuColor = CTU_COLORS[op.ctu] || "#f3af19";
  const sideColor = op.side === "Attacker" ? "#2b7de9" : "#e05a2b";
  const initials = op.name.slice(0, 2).toUpperCase();

  let headgearSVG = `<circle cx="50" cy="36" r="13" fill="#edf2f7"/>`;
  if (op.headgear === "Helmet") {
    headgearSVG = `
      <path d="M35 37 C35 23, 65 23, 65 37 Z" fill="#edf2f7"/>
      <rect x="37" y="36" width="26" height="6" rx="2" fill="${ctuColor}"/>
    `;
  } else if (op.headgear === "Mask/Balaclava") {
    headgearSVG = `
      <circle cx="50" cy="36" r="13" fill="#334155" stroke="#edf2f7" stroke-width="2"/>
      <rect x="40" y="32" width="20" height="5" rx="2" fill="#edf2f7"/>
    `;
  } else if (op.headgear === "Hat/Cap") {
    headgearSVG = `
      <path d="M37 34 C37 24, 63 24, 63 34 Z" fill="${ctuColor}"/>
      <rect x="37" y="33" width="31" height="3.5" rx="1.5" fill="#edf2f7"/>
      <circle cx="50" cy="39" r="10" fill="#edf2f7"/>
    `;
  } else if (op.headgear === "Glasses/Goggles") {
    headgearSVG = `
      <circle cx="50" cy="36" r="13" fill="#edf2f7"/>
      <rect x="38" y="32" width="10" height="6" rx="1.5" fill="#0b131b"/>
      <rect x="52" y="32" width="10" height="6" rx="1.5" fill="#0b131b"/>
      <line x1="48" y1="35" x2="52" y2="35" stroke="#0b131b" stroke-width="2"/>
    `;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <polygon points="50,4 92,27 92,73 50,96 8,73 8,27" fill="#0b131b" stroke="${ctuColor}" stroke-width="4"/>
      <polygon points="50,10 86,30 86,70 50,90 14,70 14,30" fill="${ctuColor}" fill-opacity="0.2"/>
      ${headgearSVG}
      <path d="M28 74 C28 56, 72 56, 72 74 Z" fill="#cbd5e1"/>
      <rect x="24" y="72" width="52" height="16" rx="3" fill="${sideColor}"/>
      <text x="50" y="83" font-family="Arial, sans-serif" font-size="11" font-weight="900" fill="#ffffff" text-anchor="middle">${initials} • ${op.speed}S</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Helper shorthand: [id, name, side, speed, gender, headgear, origin, region, ctu, gadgetType, gadgetName, facialHair, slug]
const RAW_OPS = [
  // ================= ATTACKERS (37) =================
  ["sledge", "Sledge", "Attacker", 2, "Male", "Mask/Balaclava", "UK", "Europe", "SAS", "Breach", "Tactical Breaching Hammer", false, "sledge"],
  ["thatcher", "Thatcher", "Attacker", 1, "Male", "Mask/Balaclava", "UK", "Europe", "SAS", "Anti-Gadget", "EMP Grenades", false, "thatcher"],
  ["ash", "Ash", "Attacker", 3, "Female", "Hat/Cap", "Israel / USA", "North America", "FBI SWAT", "Breach", "Breaching Rounds", false, "ash"],
  ["thermite", "Thermite", "Attacker", 2, "Male", "Helmet", "USA", "North America", "FBI SWAT", "Breach", "Exothermic Charge", false, "thermite"],
  ["twitch", "Twitch", "Attacker", 2, "Female", "Mask/Balaclava", "France", "Europe", "GIGN", "Anti-Gadget", "Shock Drones", false, "twitch"],
  ["montagne", "Montagne", "Attacker", 1, "Male", "Helmet", "France", "Europe", "GIGN", "Shield", "Le Roc Extendable Shield", false, "montagne"],
  ["glaz", "Glaz", "Attacker", 2, "Male", "Hat/Cap", "Russia", "Europe", "Spetsnaz", "Intel/Trap", "Flip Sight Thermal Scope", false, "glaz"],
  ["fuze", "Fuze", "Attacker", 1, "Male", "Helmet", "Russia", "Europe", "Spetsnaz", "Breach", "Cluster Charge", false, "fuze"],
  ["blitz", "Blitz", "Attacker", 2, "Male", "Helmet", "Germany", "Europe", "GSG 9", "Shield", "G52-Tactical Flash Shield", false, "blitz"],
  ["iq", "IQ", "Attacker", 3, "Female", "Helmet", "Germany", "Europe", "GSG 9", "Intel/Trap", "Electronics Detector", false, "iq"],
  ["buck", "Buck", "Attacker", 2, "Male", "Hat/Cap", "Canada", "North America", "JTF2", "Breach", "Skeleton Key Underbarrel", true, "buck"],
  ["blackbeard", "Blackbeard", "Attacker", 2, "Male", "Helmet", "USA", "North America", "Navy SEALs", "Shield", "Rifle-Shield", true, "blackbeard"],
  ["capitao", "Capitão", "Attacker", 3, "Male", "Bare Head", "Brazil", "South America", "BOPE", "Support/Heal", "Tactical Crossbow", true, "capitao"],
  ["hibana", "Hibana", "Attacker", 3, "Female", "Bare Head", "Japan", "Asia", "SAT", "Breach", "X-KAIROS Launcher", false, "hibana"],
  ["jackal", "Jackal", "Attacker", 2, "Male", "Helmet", "Spain", "Europe", "GEO", "Intel/Trap", "Eyenox Model III Tracker", true, "jackal"],
  ["ying", "Ying", "Attacker", 2, "Female", "Glasses/Goggles", "Hong Kong", "Asia", "SDU", "Support/Heal", "Candela Flash Charges", false, "ying"],
  ["zofia", "Zofia", "Attacker", 2, "Female", "Hat/Cap", "Poland", "Europe", "GROM", "Breach", "KS79 Lifeline", false, "zofia"],
  ["dokkaebi", "Dokkaebi", "Attacker", 3, "Female", "Glasses/Goggles", "South Korea", "Asia", "707th SMB", "Intel/Trap", "Logic Bomb", false, "dokkaebi"],
  ["lion", "Lion", "Attacker", 2, "Male", "Helmet", "France", "Europe", "CBRN", "Intel/Trap", "EE-ONE-D Scan Drone", true, "lion"],
  ["finka", "Finka", "Attacker", 2, "Female", "Helmet", "Belarus", "Europe", "CBRN", "Support/Heal", "Adrenal Surge", false, "finka"],
  ["maverick", "Maverick", "Attacker", 3, "Male", "Hat/Cap", "USA", "North America", "GSUTR", "Breach", "Breaching Torch", true, "maverick"],
  ["nomad", "Nomad", "Attacker", 2, "Female", "Bare Head", "Morocco", "Africa", "GIGR", "Intel/Trap", "Airjab Launcher", false, "nomad"],
  ["gridlock", "Gridlock", "Attacker", 1, "Female", "Hat/Cap", "Australia", "Oceania", "SASR", "Intel/Trap", "Trax Stingers", false, "gridlock"],
  ["nokk", "Nøkk", "Attacker", 2, "Female", "Mask/Balaclava", "Denmark", "Europe", "Jaeger Corps", "Intel/Trap", "HEL Presence Reduction", false, "nokk"],
  ["amaru", "Amaru", "Attacker", 2, "Female", "Glasses/Goggles", "Peru", "South America", "APCA", "Breach", "Garra Hook", false, "amaru"],
  ["kali", "Kali", "Attacker", 2, "Female", "Bare Head", "India", "Asia", "NIGHTHAVEN", "Anti-Gadget", "LV Explosive Lance", false, "kali"],
  ["iana", "Iana", "Attacker", 2, "Female", "Bare Head", "Netherlands", "Europe", "REU", "Intel/Trap", "Gemini Replicator", false, "iana"],
  ["ace", "Ace", "Attacker", 2, "Male", "Mask/Balaclava", "Norway", "Europe", "NIGHTHAVEN", "Breach", "S.E.L.M.A. Aqua Breacher", false, "ace"],
  ["zero", "Zero", "Attacker", 3, "Male", "Bare Head", "USA", "North America", "ROS", "Intel/Trap", "Argus Launcher", true, "zero"],
  ["flores", "Flores", "Attacker", 2, "Male", "Glasses/Goggles", "Argentina", "South America", "Viperstrike", "Breach", "RCE-Ratero Charge", true, "flores"],
  ["osa", "Osa", "Attacker", 2, "Female", "Glasses/Goggles", "Croatia", "Europe", "NIGHTHAVEN", "Shield", "Talon-8 Clear Shield", false, "osa"],
  ["sens", "Sens", "Attacker", 1, "Non-Binary", "Bare Head", "Belgium", "Europe", "SFG", "Support/Heal", "R.O.U. Projector System", false, "sens"],
  ["grim", "Grim", "Attacker", 3, "Male", "Bare Head", "Singapore", "Asia", "NIGHTHAVEN", "Intel/Trap", "Kawan Hive Launcher", false, "grim"],
  ["brava", "Brava", "Attacker", 3, "Female", "Hat/Cap", "Brazil", "South America", "Viperstrike", "Anti-Gadget", "Kludge Drone", false, "brava"],
  ["ram", "Ram", "Attacker", 1, "Female", "Helmet", "South Korea", "Asia", "Redhammer", "Breach", "BU-GI Auto-Breacher", false, "ram"],
  ["deimos", "Deimos", "Attacker", 2, "Male", "Mask/Balaclava", "USA", "North America", "Keres Legion", "Intel/Trap", "DeathMARK Tracker", false, "deimos"],
  ["striker", "Striker", "Attacker", 2, "Male", "Mask/Balaclava", "USA", "North America", "Viperstrike", "Breach", "Dual Secondary Gadgets", false, "recruit"],

  // ================= DEFENDERS (36) =================
  ["smoke", "Smoke", "Defender", 2, "Male", "Mask/Balaclava", "UK", "Europe", "SAS", "Intel/Trap", "Remote Gas Grenades", false, "smoke"],
  ["mute", "Mute", "Defender", 1, "Male", "Mask/Balaclava", "UK", "Europe", "SAS", "Anti-Gadget", "Signal Disruptors", false, "mute"],
  ["castle", "Castle", "Defender", 2, "Male", "Helmet", "USA", "North America", "FBI SWAT", "Support/Heal", "Armor Panels", false, "castle"],
  ["pulse", "Pulse", "Defender", 3, "Male", "Glasses/Goggles", "USA", "North America", "FBI SWAT", "Intel/Trap", "Cardiac Sensor", false, "pulse"],
  ["doc", "Doc", "Defender", 1, "Male", "Helmet", "France", "Europe", "GIGN", "Support/Heal", "Stim Pistol", false, "doc"],
  ["rook", "Rook", "Defender", 1, "Male", "Helmet", "France", "Europe", "GIGN", "Support/Heal", "Armor Pack", false, "rook"],
  ["kapkan", "Kapkan", "Defender", 2, "Male", "Mask/Balaclava", "Russia", "Europe", "Spetsnaz", "Intel/Trap", "Entry Denial Device", false, "kapkan"],
  ["tachanka", "Tachanka", "Defender", 1, "Male", "Helmet", "Russia", "Europe", "Spetsnaz", "Support/Heal", "Shumikha Launcher", false, "tachanka"],
  ["jager", "Jäger", "Defender", 2, "Male", "Helmet", "Germany", "Europe", "GSG 9", "Anti-Gadget", "Active Defense System", false, "jager"],
  ["bandit", "Bandit", "Defender", 3, "Male", "Helmet", "Germany", "Europe", "GSG 9", "Anti-Gadget", "Shock Wire", false, "bandit"],
  ["frost", "Frost", "Defender", 2, "Female", "Mask/Balaclava", "Canada", "North America", "JTF2", "Intel/Trap", "Welcome Mat", false, "frost"],
  ["valkyrie", "Valkyrie", "Defender", 2, "Female", "Hat/Cap", "USA", "North America", "Navy SEALs", "Intel/Trap", "Black Eye Cameras", false, "valkyrie"],
  ["caveira", "Caveira", "Defender", 3, "Female", "Bare Head", "Brazil", "South America", "BOPE", "Intel/Trap", "Silent Step / Interrogation", false, "caveira"],
  ["echo", "Echo", "Defender", 1, "Male", "Bare Head", "Japan", "Asia", "SAT", "Intel/Trap", "Yokai Hover Drones", false, "echo"],
  ["mira", "Mira", "Defender", 1, "Female", "Helmet", "Spain", "Europe", "GEO", "Intel/Trap", "Black Mirror", false, "mira"],
  ["lesion", "Lesion", "Defender", 2, "Male", "Helmet", "Hong Kong", "Asia", "SDU", "Intel/Trap", "Gu Mines", false, "lesion"],
  ["ela", "Ela", "Defender", 3, "Female", "Hat/Cap", "Poland", "Europe", "GROM", "Intel/Trap", "Grzmot Mines", false, "ela"],
  ["vigil", "Vigil", "Defender", 3, "Male", "Mask/Balaclava", "South Korea", "Asia", "707th SMB", "Intel/Trap", "ERC-7 Video Disruptor", false, "vigil"],
  ["maestro", "Maestro", "Defender", 1, "Male", "Hat/Cap", "Italy", "Europe", "GIS", "Intel/Trap", "Evil Eye Turrets", true, "maestro"],
  ["alibi", "Alibi", "Defender", 3, "Female", "Mask/Balaclava", "Libya / Italy", "Europe", "GIS", "Intel/Trap", "Prisma Holograms", false, "alibi"],
  ["clash", "Clash", "Defender", 1, "Female", "Bare Head", "UK", "Europe", "GSUTR", "Shield", "CCE Electro Shield", false, "clash"],
  ["kaid", "Kaid", "Defender", 1, "Male", "Hat/Cap", "Morocco", "Africa", "GIGR", "Anti-Gadget", "Rtila Electroclaw", true, "kaid"],
  ["mozzie", "Mozzie", "Defender", 2, "Male", "Helmet", "Australia", "Oceania", "SASR", "Anti-Gadget", "Pest Launcher", true, "mozzie"],
  ["warden", "Warden", "Defender", 2, "Male", "Glasses/Goggles", "USA", "North America", "Secret Service", "Anti-Gadget", "Glance Smart Glasses", true, "warden"],
  ["goyo", "Goyo", "Defender", 2, "Male", "Bare Head", "Mexico", "North America", "FES", "Intel/Trap", "Volcán Canister", true, "goyo"],
  ["wamai", "Wamai", "Defender", 2, "Male", "Bare Head", "Kenya", "Africa", "NIGHTHAVEN", "Anti-Gadget", "Mag-NET System", false, "wamai"],
  ["oryx", "Oryx", "Defender", 2, "Male", "Bare Head", "Jordan", "Asia", "GIGR", "Breach", "Remah Dash", true, "oryx"],
  ["melusi", "Melusi", "Defender", 3, "Female", "Bare Head", "South Africa", "Africa", "ITF", "Intel/Trap", "Banshee Sonic Defense", false, "melusi"],
  ["aruni", "Aruni", "Defender", 2, "Female", "Bare Head", "Thailand", "Asia", "NIGHTHAVEN", "Anti-Gadget", "Surya Laser Gate", false, "aruni"],
  ["thunderbird", "Thunderbird", "Defender", 2, "Female", "Bare Head", "Canada", "North America", "Wolfguard", "Support/Heal", "Kóna Healing Station", false, "thunderbird"],
  ["thorn", "Thorn", "Defender", 2, "Female", "Bare Head", "Ireland", "Europe", "GDA", "Intel/Trap", "Razorbloom Shell", false, "thorn"],
  ["azami", "Azami", "Defender", 2, "Female", "Mask/Balaclava", "Japan", "Asia", "Viperstrike", "Support/Heal", "Kiba Barrier", false, "azami"],
  ["solis", "Solis", "Defender", 2, "Female", "Helmet", "Colombia", "South America", "Ghosteyes", "Intel/Trap", "SPEC-IO Electro-Sensor", false, "solis"],
  ["fenrir", "Fenrir", "Defender", 2, "Male", "Bare Head", "Sweden", "Europe", "Redhammer", "Intel/Trap", "F-NATT Dread Mine", false, "fenrir"],
  ["tubarao", "Tubarão", "Defender", 2, "Male", "Bare Head", "Portugal", "Europe", "Wolfguard", "Anti-Gadget", "Zoto Canister", true, "tubarao"],
  ["sentry", "Sentry", "Defender", 2, "Male", "Mask/Balaclava", "USA", "North America", "Viperstrike", "Support/Heal", "Dual Secondary Gadgets", false, "recruit"]
];

const OPERATORS = RAW_OPS.map((row) => {
  const [
    id,
    name,
    side,
    speed,
    gender,
    headgear,
    origin,
    region,
    ctu,
    gadgetType,
    gadgetName,
    facialHair,
    slug
  ] = row;

  const armor = 4 - speed;
  const op = {
    id,
    name,
    side,
    speed,
    armor,
    gender,
    headgear,
    origin,
    region,
    ctu,
    gadgetType,
    gadgetName,
    facialHair,
    cdnImage: `https://r6operators.marcopixel.eu/icons/png/${slug}.png`,
    fallbackImage: ""
  };
  op.fallbackImage = createFallbackBadgeSVG(op);
  return op;
});
