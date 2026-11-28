/* GM Soundboard — combat tracker (Cyberpunk RED).
 * A second view next to the sound pads: enemy pregens, HP / armour tracking,
 * initiative and a roll log. Self-contained; state is saved through
 * api.combat_load / api.combat_save (falls back to localStorage). */
"use strict";
(() => {
  const TIER = { 0: "Player", 1: "Mook", 2: "Lieutenant", 3: "Mini-boss", 4: "Boss" };
  const SRC = {
    core: "Core Rulebook p. 412–417", hm: "Hardened Mooks DLC", hl: "Hardened Lieutenants DLC",
    hmb: "Hardened Mini Bosses DLC", my: "Custom",
  };
  const SN = ["INT", "REF", "DEX", "TECH", "COOL", "WILL", "MOVE", "BODY", "EMP"];
  const N = null;
  // s: [INT, REF, DEX, TECH, COOL, WILL, MOVE, BODY, EMP]; w: [name, damage]; v: needs checking against the book
  const PRESETS = [
    { id: "bodyguard", name: "Bodyguard", tier: 1, src: "core", s: [3, 6, 5, 2, 4, 4, 4, 6, 3], hp: 35, ds: 6, sp: 7, armor: "Kevlar", w: [["Poor Quality Shotgun", "5d6"], ["Very Heavy Pistol", "4d6"]], skills: "", gear: "Radio communicator, slug ammo x25", v: 1 },
    { id: "booster", name: "Boosterganger", tier: 1, src: "core", s: [2, 6, 5, 2, 4, 2, 4, 4, 3], hp: 20, ds: 4, sp: 4, armor: "Leathers", w: [["Very Heavy Pistol", "4d6"], ["Rippers", "2d6"]], skills: "Athletics 9, Brawling 9, Melee Weapon 11, Perception 6, Resist Torture/Drugs 4, Stealth 7", gear: "Rippers, techhair, disposable cellphone, VH pistol ammo x30", v: 1 },
    { id: "roadganger", name: "Road Ganger", tier: 1, src: "core", s: [4, 6, 4, 4, 3, 3, 3, 3, 3], hp: 25, ds: 3, sp: 4, armor: "Leathers", w: [["Very Heavy Pistol", "4d6"], ["Crossbow", "4d6"], ["Light Melee Weapon", "1d6"]], skills: "", gear: "Neural link (interface plugs), rope, flashlight, VH pistol ammo x20, arrows x20", v: 1 },
    { id: "secop", name: "Security Operative", tier: 1, src: "core", s: [3, 7, 4, 2, 2, 3, 3, 5, 3], hp: 30, ds: 5, sp: 7, armor: "Kevlar", w: [["Poor Quality Assault Rifle", "5d6"], ["Very Heavy Pistol", "4d6"]], skills: "Athletics 8, Autofire 10", gear: "Radio communicator", v: 1 },
    { id: "netrunner", name: "Netrunner", tier: 2, src: "core", s: [N, N, N, N, N, N, N, 3, N], hp: 30, ds: 3, sp: 11, armor: "Bodyweight Suit", w: [["Very Heavy Pistol", "4d6"]], skills: "Perception 11, Stealth 8, Resist Torture/Drugs 7", gear: "Cyberdeck: Banhammer, DeckKRASH, Eraser, Hellbolt, Shield, Sword, Worm. Virtuality goggles, neural link (interface plugs)", v: 1 },
    { id: "reclaimer", name: "Reclaimer Chief", tier: 2, src: "core", s: [3, 6, 6, 5, 4, 5, 4, 6, 4], hp: 40, ds: 6, sp: 11, armor: "Light Armorjack", w: [["Shotgun", "5d6"], ["Heavy Pistol", "3d6"], ["Light Melee Weapon", "1d6"]], skills: "", gear: "Agent, grapple gun, radio communicator, tent, nasal filters, neural link (chipware socket, tactile boost)", v: 1 },
    { id: "secofficer", name: "Security Officer", tier: 2, src: "core", s: [4, 6, 4, 4, 6, 5, 4, 7, 4], hp: 40, ds: 7, sp: 12, armor: "Medium Armorjack (the -2 penalty is already in REF/DEX/MOVE)", w: [["Assault Rifle", "5d6"], ["Very Heavy Pistol", "4d6"]], skills: "", gear: "Bulletproof shield (10 HP), handcuffs x2, radio communicator, neural link (Kerenzikov)", v: 1 },
    { id: "outrider", name: "Outrider", tier: 3, src: "core", s: [6, 8, 8, 3, 5, 6, 6, 6, 6], hp: 40, ds: 6, sp: 11, armor: "Light Armorjack", w: [["Assault Rifle", "5d6"], ["Very Heavy Pistol", "4d6"], ["Light Melee Weapon", "1d6"]], skills: "", gear: "", v: 1 },
    { id: "pyro", name: "Pyro", tier: 3, src: "core", s: [N, N, N, N, N, N, N, 5, N], hp: 35, ds: 5, sp: 11, armor: "Light Armorjack", w: [["Flamethrower", "3d6"], ["Heavy Pistol", "3d6"], ["Heavy Melee Weapon", "3d6"]], skills: "", gear: "Incendiary grenade x1, flashbang x1, cyberaudio (level dampers), cybereyes x2 (anti-dazzle), nasal filters", v: 1 },
    { id: "cyberpsycho", name: "Cyberpsycho", tier: 4, src: "core", s: [N, N, N, N, N, N, N, 10, N], hp: 55, ds: 10, sp: 11, armor: "Subdermal Armor", w: [["Popup Grenade Launcher", "6d6"], ["Popup Heavy SMG", "3d6"], ["Cybersnake", "4d6"], ["Wolvers", "3d6"]], skills: "", gear: "Pain editor (ignores wound penalties), jump boosters, grafted muscle, armor-piercing grenades x2", v: 1 },

    { id: "h-bodyguard", name: "Hardened Bodyguard", tier: 1, hard: 1, src: "hm", s: [4, 6, 6, 2, 4, 4, 5, 7, 3], hp: 40, ds: 7, sp: 11, armor: "Light Armorjack", w: [["Poor Quality Shotgun", "5d6"], ["Brawling", "3d6"]], skills: "Athletics 9, Brawling 13, Concentration 6, Evasion 8, Perception 10, Resist Torture/Drugs 8, Shoulder Arms 10", gear: "Slug ammo x25, radio communicator" },
    { id: "h-booster", name: "Hardened Boosterganger", tier: 1, hard: 1, src: "hm", s: [4, 6, 5, 2, 4, 4, 6, 4, 3], hp: 30, ds: 4, sp: 4, armor: "Leathers", w: [["Poor Quality VH Pistol", "4d6"], ["Wolvers", "3d6"]], skills: "Athletics 9, Brawling 9, Concentration 8, Evasion 7, Handgun 12, Melee Weapon 12, Perception 8, Resist Torture/Drugs 8", gear: "VH pistol ammo x30, Black Lace x1, wolvers, techhair, disposable cellphone" },
    { id: "h-roadganger", name: "Hardened Road Ganger", tier: 1, hard: 1, src: "hm", s: [6, 6, 6, 4, 3, 3, 5, 3, 3], hp: 25, ds: 3, sp: 7, armor: "Kevlar", w: [["Poor Quality VH Pistol", "4d6"], ["Poor Quality Very Heavy Melee Weapon", "4d6"]], skills: "Athletics 8, Brawling 8, Concentration 5, Evasion 11, Handgun 10, Melee Weapon 12, Perception 10", gear: "VH pistol ammo x20, rope, flashlight, neural link (interface plugs)" },
    { id: "h-secop", name: "Hardened Security Operative", tier: 1, hard: 1, src: "hm", s: [5, 7, 4, 2, 2, 3, 4, 5, 3], hp: 30, ds: 5, sp: 11, armor: "Light Armorjack", w: [["Poor Quality Assault Rifle", "5d6"], ["Poor Quality VH Pistol", "4d6"]], skills: "Athletics 8, Autofire 14, Brawling 8, Concentration 7, Evasion 6, Handgun 12, Melee Weapon 6, Perception 8, Resist Torture/Drugs 8, Shoulder Arms 12", gear: "Rifle ammo x40, VH pistol ammo x20, radio communicator" },

    { id: "h-net-ap", name: "Hardened Netrunner (anti-personnel)", tier: 2, hard: 1, src: "hl", s: [7, 5, 4, 7, 4, 7, 5, 4, 4], hp: 40, ds: 4, sp: 11, armor: "Light Armorjack", w: [["Very Heavy Pistol", "4d6"]], skills: "Evasion 10, Brawling 6, Handgun 12, Perception 11, Athletics 9, Resist Torture/Drugs 9, Concentration 11. Interface 4", gear: "Cyberdeck: Armor x2, Banhammer, DeckKRASH, Hellbolt x2, Shield. Virtuality goggles, neural link, pistol ammo x50", v: 1 },
    { id: "h-net-prog", name: "Hardened Netrunner (anti-program)", tier: 2, hard: 1, src: "hl", s: [7, 5, 4, 7, 4, 7, 5, 4, 4], hp: 40, ds: 4, sp: 11, armor: "Light Armorjack", w: [["Very Heavy Pistol", "4d6"]], skills: "Evasion 10, Brawling 6, Handgun 12, Perception 11, Athletics 9, Resist Torture/Drugs 9, Concentration 11. Interface 4", gear: "Cyberdeck: Armor, Killer, Speedy Gonzalvez x2, Sword x2. Virtuality goggles, neural link, pistol ammo x50", v: 1 },
    { id: "h-recl-l", name: "Hardened Reclaimer Chief (Lightning)", tier: 2, hard: 1, src: "hl", s: [3, 8, 6, 5, 4, 5, 6, 6, 4], hp: 40, ds: 6, sp: 11, armor: "Light Armorjack", w: [["Shotgun", "5d6"], ["Heavy Melee Weapon", "3d6"]], skills: "Evasion 12, Brawling 8, Melee Weapon 14, Shoulder Arms 14, Perception 8, Athletics 12, Resist Torture/Drugs 10, Concentration 7", gear: "Neural link (Kerenzikov), slug ammo x25, agent, radio communicator" },
    { id: "h-recl-t", name: "Hardened Reclaimer Chief (Thunder)", tier: 2, hard: 1, src: "hl", s: [3, 6, 6, 5, 4, 5, 4, 6, 4], hp: 40, ds: 6, sp: 11, armor: "Light Armorjack", w: [["Popup Grenade Launcher", "6d6"], ["Heavy Melee Weapon", "3d6"]], skills: "Evasion 12, Brawling 8, Melee Weapon 14, Handgun 14, Heavy Weapons 12, Perception 8, Athletics 12, Resist Torture/Drugs 10, Concentration 7", gear: "Cyberarm with grenade launcher (AP grenade x1, smoke grenade x1), agent, radio communicator" },
    { id: "h-seco-r", name: "Hardened Security Officer (Raid)", tier: 2, hard: 1, src: "hl", s: [5, 8, 6, 4, 6, 5, 6, 7, 5], hp: 40, ds: 7, sp: 11, armor: "Light Armorjack", w: [["Assault Rifle", "5d6"], ["Underbarrel Shotgun", "5d6"]], skills: "Evasion 10, Brawling 12, Handgun 12, Shoulder Arms 12, Autofire 12, Perception 7, Athletics 12, Resist Torture/Drugs 10, Concentration 7", gear: "Rifle ammo x50, expansive slugs x2, flashbang x1, cyberlegs x2, grapple gun" },
    { id: "h-seco-s", name: "Hardened Security Officer (Siege)", tier: 2, hard: 1, src: "hl", s: [5, 6, 4, 4, 6, 5, 4, 7, N], hp: 40, ds: 7, sp: 13, armor: "Heavy Armorjack (the -2 penalty is already applied)", w: [["Heavy SMG", "3d6"]], skills: "Evasion 8, Brawling 10, Handgun 10, Autofire 12, Perception 7, Athletics 10, Resist Torture/Drugs 10, Concentration 7 (all with the armour penalty)", gear: "Bulletproof shield, pistol ammo x80, teargas grenades x2, handcuffs x2, cybereyes x2, nasal filters", v: 1 },

    { id: "h-assassin", name: "Hardened Arasaka Assassin", tier: 3, hard: 1, src: "hmb", s: [6, 8, 8, 6, 5, 8, 8, 8, 5], hp: 50, ds: 8, sp: 11, armor: "Armour: check the PDF", w: [["Excellent Quality Heavy Melee Weapon", "3d6"], ["Martial Arts", "3d6"]], skills: "Athletics 10, Brawling 16, Concentration 10, Evasion 16, Martial Arts (Karate) 16, Melee Weapon 16, Perception 8, Resist Torture/Drugs 16. Combat Awareness 6", gear: "Sandevistan, neural link, cybereyes x2 (low light / IR / UV), smoke grenade x1", v: 1 },
    { id: "h-execprot", name: "Hardened Executive Protection", tier: 3, hard: 1, src: "hmb", s: [7, 8, 8, 8, 7, 8, 5, 12, 4], hp: 60, ds: 12, sp: 11, armor: "Armour: check the PDF", w: [["Martial Arts", "4d6"]], skills: "Athletics 10, Brawling 16, Concentration 12, Evasion 14, Martial Arts (Judo) 16, Perception 9. Combat Awareness 6", gear: "Implanted linear frame Sigma, grafted muscle, cybereye (MicroVideo), agent, radio communicator", v: 1 },
    { id: "h-militech", name: "Hardened Militech Veteran", tier: 3, hard: 1, src: "hmb", s: [6, 8, 8, 6, 5, 8, 7, 10, 4], hp: 55, ds: 10, sp: 11, armor: "Armour: check the PDF", w: [["Assault Rifle", "5d6"], ["Underbarrel Shotgun", "5d6"], ["Heavy Pistol", "3d6"]], skills: "Athletics 16, Brawling 16, Concentration 10, Evasion 16, Handgun 16, Perception 8, Resist Torture/Drugs 16, Shoulder Arms 16. Combat Awareness 6", gear: "Armor-piercing ammo (pistol x10, rifle x10, slugs x10), Black Lace x4, grafted muscle, radio communicator", v: 1 },
    { id: "h-outrider", name: "Hardened Outrider", tier: 3, hard: 1, src: "hmb", s: [6, 8, 8, 5, 7, 8, 6, 8, 6], hp: 50, ds: 8, sp: 11, armor: "Armour: check the PDF", w: [["Assault Rifle w/ Drum Magazine", "5d6"], ["Excellent Quality Heavy Melee Weapon", "3d6"]], skills: "Athletics 10, Autofire 16, Brawling 16, Concentration 10, Evasion 16, Melee Weapon 16, Perception 8, Resist Torture/Drugs 16, Shoulder Arms 16. Moto 6", gear: "Rifle ammo x100, homing tracers, cyberaudio (amplified hearing), cybereye (targeting scope, teleoptics), neural link", v: 1 },
    { id: "h-pyro", name: "Hardened Pyro", tier: 3, hard: 1, src: "hmb", s: [8, 8, 8, 8, 5, 8, 6, 8, 2], hp: 50, ds: 8, sp: 11, armor: "Armour: check the PDF", w: [["Excellent Quality Flamethrower", "3d6"], ["Poor Quality Rocket Launcher", "8d6"]], skills: "Athletics 10, Brawling 16, Concentration 10, Evasion 16, Heavy Weapons 16, Perception 10. Combat Awareness 4", gear: "Flamethrower ammo x16, incendiary rocket x1, flashbang x1, synthcoke x4, cyberarms x2, shoulder mount, cybereyes (anti-dazzle)", v: 1 },
    { id: "h-sniper", name: "Hardened Sniper", tier: 3, hard: 1, src: "hmb", s: [7, 8, 8, 4, 7, 8, 6, 6, 4], hp: 45, ds: 6, sp: 11, armor: "Armour: check the PDF", w: [["Excellent Quality Sniper Rifle w/ Scope", "5d6"]], skills: "Athletics 10, Brawling 10, Concentration 10, Evasion 16, Perception 15, Shoulder Arms 16. Combat Awareness 6", gear: "Armor-piercing ammo x16, cybereyes x2 (low light / IR / UV, targeting scope), disposable cellphone", v: 1 },
  ];

  // weapon skill per pregen weapon, printed skill bases, stat patches
  const FIX={"bodyguard":{"t":[["shoulder"],["handgun"]],"sk":{"handgun":10,"shoulder":10,"brawl":11,"evasion":7},"skills":"Athletics 9, Brawling 11, Evasion 7, Handgun 10, Shoulder Arms 10, Perception 9"},"booster":{"t":[["handgun"],["melee"]],"sk":{"handgun":12,"melee":11,"brawl":9,"evasion":7},"skills":"Athletics 9, Brawling 9, Evasion 7, Handgun 12, Melee Weapon 11, Perception 6, Resist Torture/Drugs 4, Stealth 7"},"roadganger":{"t":[["handgun"],["archery"],["melee"]],"sk":{"handgun":10,"archery":10,"brawl":6,"evasion":6},"skills":"Archery 10, Athletics 10, Brawling 6, Evasion 6, Handgun 10, Drive Land Vehicle 12"},"secop":{"t":[["shoulder"],["handgun"]],"sk":{"autofire":10},"add":[["Rifle autofire (damage x amount over the DV, up to x4)","2d6","autofire"]]},"netrunner":{"t":[["handgun"]],"sk":{},"s":{"0":7,"1":5,"2":4,"3":7,"4":4,"5":4,"6":5,"8":4}},"reclaimer":{"t":[["shoulder"],["handgun"],["melee"]],"sk":{"shoulder":10,"handgun":10,"melee":10,"brawl":8,"evasion":8},"skills":"Evasion 8, Brawling 8, Melee Weapon 10, Handgun 10, Shoulder Arms 10, Perception 8, Athletics 12, Resist Torture/Drugs 10, Stealth 10"},"secofficer":{"t":[["shoulder"],["handgun"]],"sk":{"shoulder":8,"melee":8},"skills":"Melee Weapon 8, Shoulder Arms 8, Perception 6, Resist Torture/Drugs 10 (with the armour penalty)"},"outrider":{"t":[["shoulder"],["handgun"],["melee"]],"sk":{"shoulder":14,"handgun":14,"melee":12,"evasion":14},"skills":"Evasion 14, Handgun 14, Melee Weapon 12, Shoulder Arms 14, Perception 14, Resist Torture/Drugs 12, Stealth 12"},"pyro":{"t":[["heavy"],["handgun"],["melee"]],"sk":{"heavy":14,"handgun":14,"melee":11,"brawl":8,"evasion":11},"s":{"1":8,"2":8},"skills":"Heavy Weapons 14, Handgun 14, Melee Weapon 11, Evasion 11, Brawling 8 (estimate, check against the book)"},"cyberpsycho":{"t":[["heavy"],["handgun"],["melee"],["melee"]],"sk":{"heavy":14,"handgun":12,"autofire":14,"melee":17,"brawl":15,"evasion":13},"s":{"1":8,"2":8},"skills":"Heavy Weapons 14, Handgun 12, Autofire 14, Melee Weapon 17, Brawling 15, Evasion 13 (estimate, check against the book)","add":[["SMG autofire (damage x amount over the DV, up to x3)","2d6","autofire"]]},"h-bodyguard":{"t":[["shoulder"],["brawl"]],"sk":{"shoulder":10,"brawl":13,"evasion":8}},"h-booster":{"t":[["handgun"],["melee"]],"sk":{"handgun":12,"melee":12,"brawl":9,"evasion":7}},"h-roadganger":{"t":[["handgun"],["melee"]],"sk":{"handgun":10,"melee":12,"brawl":8,"evasion":11}},"h-secop":{"t":[["shoulder"],["handgun"]],"sk":{"autofire":14,"handgun":12,"shoulder":12,"melee":6,"brawl":8,"evasion":6},"add":[["Rifle autofire (damage x amount over the DV, up to x4)","2d6","autofire"]]},"h-net-ap":{"t":[["handgun"]],"sk":{"handgun":12,"brawl":6,"evasion":10}},"h-net-prog":{"t":[["handgun"]],"sk":{"handgun":12,"brawl":6,"evasion":10}},"h-recl-l":{"t":[["shoulder"],["melee"]],"sk":{"melee":14,"shoulder":14,"brawl":8,"evasion":12}},"h-recl-t":{"t":[["heavy"],["melee"]],"sk":{"melee":14,"handgun":14,"heavy":12,"brawl":8,"evasion":12}},"h-seco-r":{"t":[["shoulder"],["shoulder"]],"sk":{"handgun":12,"shoulder":12,"autofire":12,"brawl":12,"evasion":10},"add":[["Rifle autofire (damage x amount over the DV, up to x4)","2d6","autofire"]]},"h-seco-s":{"t":[["handgun"]],"sk":{"handgun":10,"autofire":12,"brawl":10,"evasion":8},"add":[["SMG autofire (damage x amount over the DV, up to x3)","2d6","autofire"]]},"h-assassin":{"t":[["melee",1],["martial"]],"sk":{"melee":16,"martial":16,"brawl":16,"evasion":16}},"h-execprot":{"t":[["martial"]],"sk":{"martial":16,"brawl":16,"evasion":14}},"h-militech":{"t":[["shoulder"],["shoulder"],["handgun"]],"sk":{"handgun":16,"shoulder":16,"brawl":16,"evasion":16}},"h-outrider":{"t":[["shoulder"],["melee",1]],"sk":{"autofire":16,"shoulder":16,"melee":16,"brawl":16,"evasion":16},"add":[["Rifle autofire (damage x amount over the DV, up to x4)","2d6","autofire"]]},"h-pyro":{"t":[["heavy",1],["heavy"]],"sk":{"heavy":16,"brawl":16,"evasion":16}},"h-sniper":{"t":[["shoulder",1]],"sk":{"shoulder":16,"brawl":10,"evasion":16}}};
  PRESETS.forEach(p=>{const f=FIX[p.id];if(!f)return;
    p.w.forEach((w,i)=>{const t=f.t[i]||[];w[2]=t[0]||null;w[3]=t[1]||0});
    (f.add||[]).forEach(a=>p.w.push([a[0],a[1],a[2],0]));
    p.sk=f.sk;if(f.s)for(const k in f.s)p.s[k]=f.s[k];if(f.skills)p.skills=f.skills});
  PRESETS.find((p) => p.id === "cyberpsycho").np = 1; // pain editor: no wound penalties

  /* ------------------------------------------------------------------ state */
  const LS_KEY = "gmsb.combat.v1";
  let S = { enc: [], round: 1, turn: null, custom: {}, log: [], mook: true, atk: true, seq: 1, view: "sounds", enabled: false };
  let loaded = false;
  let undo = [];
  const openCards = new Set();
  const ui = {};
  const flt = { tier: 0, hard: 0, q: "" };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const d = (n) => 1 + Math.floor(Math.random() * n);
  const backend = () => (window.pywebview && window.pywebview.api && window.pywebview.api.combat_save ? window.pywebview.api : null);

  let saveTimer = null;
  function save() {
    if (!loaded) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const txt = JSON.stringify(S);
      const b = backend();
      if (b) b.combat_save(txt).catch(() => {});
      else { try { localStorage.setItem(LS_KEY, txt); } catch { /* storage unavailable */ } }
    }, 250);
  }
  function adopt(txt) {
    try {
      const j = typeof txt === "string" && txt ? JSON.parse(txt) : null;
      if (j && Array.isArray(j.enc)) S = Object.assign(S, j);
    } catch { /* corrupt save: start clean */ }
  }
  async function load() {
    const b = backend();
    try {
      if (b) adopt(await b.combat_load());
      else adopt(localStorage.getItem(LS_KEY));
    } catch { /* nothing saved */ }
    loaded = true;
    applyEnabled(true);
    render();
  }

  const snap = () => { undo.push(JSON.stringify({ enc: S.enc, round: S.round, turn: S.turn })); if (undo.length > 40) undo.shift(); };
  const log = (h) => { S.log.unshift(h); if (S.log.length > 80) S.log.length = 80; };
  const presets = () => { const m = new Map(PRESETS.map((p) => [p.id, p])); for (const k in S.custom) m.set(k, S.custom[k]); return [...m.values()]; };
  const byId = (id) => S.custom[id] || PRESETS.find((p) => p.id === id);
  const half = (hp) => Math.ceil(hp / 2);
  const find = (uid) => S.enc.find((c) => c.uid === +uid);

  /* ------------------------------------------------------------------ rules */
  function addFromPreset(id, n) {
    const p = byId(id); if (!p) return;
    snap();
    for (let i = 0; i < n; i++) {
      const same = S.enc.filter((c) => c.pid === id).length + 1;
      const sph = p.sph != null ? p.sph : p.sp || 0, spb = p.spb != null ? p.spb : p.sp || 0;
      S.enc.push({
        uid: S.seq++, pid: id, name: p.name.replace(/^Hardened /, "H. ") + " " + same, tier: p.tier, hard: p.hard || 0,
        hp: p.hp, max: p.hp, ds: p.ds || 0, sph, spb, sph0: sph, spb0: spb,
        s: (p.s || []).slice(), armor: p.armor || "", w: (p.w || []).map((x) => x.slice()),
        skills: p.skills || "", gear: p.gear || "", note: "", init: null, pen: 0, dead: false,
      });
    }
    log(`Added: ${esc(p.name)} x${n}`);
    render();
  }
  function state(c) {
    if (c.dead) return { k: "is-dead", t: "Dead" };
    if (c.hp < 1) return { k: "is-mw", t: "Mortally wounded<br>-4 · MOVE -6" };
    if (c.hp < half(c.max)) return { k: "is-sw", t: "Seriously wounded<br>-2 to actions" };
    return { k: "", t: "Fighting" };
  }
  function after(c) {
    if (c.hp < 1 && !c.dead && S.mook && c.tier === 1) { c.dead = true; log(`<span class="cb-crit">${esc(c.name)} is down</span>`); }
    if (c.hp >= 1 && c.dead) c.dead = false;
    if (c.hp > c.max) c.hp = c.max;
  }
  function applyHit(c, raw, loc, mode) {
    snap();
    const key = loc === "h" ? "sph" : "spb";
    const sp = c[key];
    const eff = mode === "ignore" ? 0 : mode === "half" ? Math.ceil(sp / 2) : sp;
    let thr = Math.max(0, raw - eff);
    if (loc === "h") thr *= 2;
    let abl = 0;
    if (thr > 0 && mode !== "ignore" && sp > 0) { abl = Math.min(sp, mode === "ap" ? 2 : 1); c[key] = sp - abl; }
    c.hp -= thr;
    const past = Math.max(0, raw - eff);
    log(`<b>${esc(c.name)}</b>: ${raw} to the ${loc === "h" ? "head" : "body"} − SP ${eff} = ${past} through` + (loc === "h" && past ? " ×2 for the head" : "") + ` → <b>-${thr} HP</b>` +
      (abl ? `, armour ${sp}→${sp - abl}` : "") + (thr === 0 ? " — did not penetrate" : ""));
    after(c);
    render();
  }
  function deathSave(c) {
    snap();
    const r = d(10), tot = r + c.pen;
    if (r !== 10 && tot < c.ds) {
      c.pen++;
      log(`<b>${esc(c.name)}</b>: death save ${tot} vs ${c.ds} — holds on (next penalty +${c.pen})`);
    } else {
      c.dead = true;
      log(`<span class="cb-crit">${esc(c.name)}: death save ${tot} vs ${c.ds} — dies</span>`);
    }
    render();
  }
  const REFK=['handgun','shoulder','heavy','archery','autofire'];
  const SKN={handgun:'Handgun',shoulder:'Shoulder Arms',heavy:'Heavy Weapons',archery:'Archery',autofire:'Autofire',melee:'Melee Weapon',brawl:'Brawling',martial:'Martial Arts',evasion:'Evasion'};
  const MELEE_RE=/холодн|ніж|меч|катан|ріпер|вулвер|кіберзм|бійк|кулак|бойов|бит|melee|knife|sword|katana|ripper|wolver|snake|brawl|martial|claw|club/i;
  // Attack base by the rules: ranged = REF + weapon skill, melee = DEX + weapon skill.
  // The stat blocks print that sum as a "skill base"; with no skill only the STAT counts.
  function baseFor(s,sk,t,q){
    const ranged=REFK.includes(t),stat=ranged?'REF':'DEX',sv=(s||[])[ranged?1:2],b=sk?sk[t]:null;
    if(b!=null)return{base:b+q,why:stat+' + '+SKN[t]+(q?' +1 quality':'')};
    if(sv!=null)return{base:sv+q,why:'only '+stat+', no skill'+(q?' +1 quality':'')};
    return{base:null,why:'no base set'};
  }
  function wInfo(holder,p,i){
    const w=holder.w[i];let t=w[2],q=w[3]||0;
    if(t==null&&p&&p!==holder&&p.w&&p.w[i]&&p.w[i][0]===w[0]){t=p.w[i][2];q=p.w[i][3]||0}
    if(typeof t==='number')return{base:t,why:'set by hand',t:null};
    if(t==null)t=MELEE_RE.test(w[0])?'melee':'handgun';
    const r=baseFor(holder.s,p&&p.sk,t,q);r.t=t;return r;
  }
  const cInfo=(c,i)=>wInfo(c,c.pid?byId(c.pid):null,i);
  function evInfo(c){const p=c.pid?byId(c.pid):null;return baseFor(c.s,p&&p.sk,'evasion',0)}
  function d10x(){const r=d(10);let x=0,tag='';if(r===10){x=d(10);tag=', critical success +'+x}else if(r===1){x=-d(10);tag=', critical failure '+x}return{r,x,tag}}
  function woundPen(c){const p=c.pid?byId(c.pid):null;return p&&p.np?0:c.hp<1?-4:c.hp<half(c.max)?-2:0}
  function checkText(c,label,info){
    const k=d10x(),pen=woundPen(c),tot=(info.base||0)+k.r+k.x+pen;
    return label+' — <b>'+tot+'</b> <span class="cb-dim">('+(info.base!=null?'base '+info.base+': ':'')+info.why+'; die '+k.r+k.tag+(pen?', wounds '+pen:'')+')</span>';
  }
  function rollWeapon(c,i){
    const [n,dm]=c.w[i];const m=/^(\d+)d(\d+)$/i.exec(String(dm).trim());
    const info=cInfo(c,i);
    const atk=S.atk!==false?checkText(c,'to hit',info):'';
    let dmg='',crit=false;
    if(m){const rolls=Array.from({length:+m[1]},()=>d(+m[2]));const sum=rolls.reduce((a,b)=>a+b,0);
      crit=info.t!=='autofire'&&+m[2]===6&&rolls.filter(x=>x===6).length>=2;
      dmg='damage <b>'+sum+'</b> <span class="cb-dim">['+rolls.join(' ')+']</span>'}
    log('<b>'+esc(c.name)+'</b> — '+esc(n)+': '+[atk,dmg].filter(Boolean).join(', ')+(crit?' <span class="cb-crit">CRIT: critical injury, +5 damage past armour</span>':''));
    render();
  }
  function rollEvasion(c){log('<b>'+esc(c.name)+'</b>: '+checkText(c,'evasion',evInfo(c)));render()}
  const order = () => S.enc.slice().sort((a, b) => (b.init ?? -99) - (a.init ?? -99));
  function rollInit() {
    snap();
    S.enc.forEach((c) => { if (c.tier !== 0 && !c.dead) c.init = (c.s && c.s[1] != null ? c.s[1] : 0) + d(10); });
    S.round = 1;
    const o = order().filter((c) => !c.dead);
    S.turn = o.length ? o[0].uid : null;
    log("Initiative rolled (REF + 1d10). Round 1.");
    render();
  }
  function nextTurn() {
    const o = order().filter((c) => !c.dead);
    if (!o.length) return;
    snap();
    let i = o.findIndex((c) => c.uid === S.turn) + 1;
    if (i >= o.length) { i = 0; S.round++; log(`— Round ${S.round} —`); }
    S.turn = o[i].uid;
    const c = o[i];
    if (c.tier !== 0 && c.hp < 1) log(`<span class="cb-crit">${esc(c.name)} is mortally wounded — death save at the start of the turn</span>`);
    render();
    const el = document.querySelector(".cb-card.is-turn");
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  /* ------------------------------------------------------------------ render */
  function renderLib() {
    const q = flt.q.trim().toLowerCase();
    const list = presets()
      .filter((p) => (!flt.tier || p.tier === flt.tier) && (flt.hard === 0 || (flt.hard === 1 ? !p.hard : !!p.hard)) &&
        (!q || (p.name + " " + p.hp).toLowerCase().includes(q)))
      .sort((a, b) => a.tier - b.tier || (a.hard || 0) - (b.hard || 0) || a.hp - b.hp);
    $("cbLib").innerHTML = list.map((p) => {
      const sp = p.sph != null ? `${p.sph}/${p.spb}` : p.sp;
      const s = p.s || [];
      return `<div class="cb-pre"><div class="cb-pre-name">${esc(p.name)}</div>
        <div class="cb-pre-add"><button class="btn small" data-add="${esc(p.id)}" data-n="1" title="Add one">+1</button><button class="btn small" data-add="${esc(p.id)}" data-n="3" title="Add three">+3</button><button class="btn small ghost" data-edit="${esc(p.id)}" title="Edit pregen">✎</button></div>
        <div class="cb-pre-st"><span class="cb-tier t${p.tier}">${TIER[p.tier]}</span> HP <b>${p.hp}</b> · SP <b>${sp}</b> · REF <b>${s[1] ?? "—"}</b> · MOVE <b>${s[6] ?? "—"}</b><br>${esc(SRC[p.src] || "")}${p.v ? ' <span class="cb-warn">· check against the book</span>' : ""}</div></div>`;
    }).join("") || '<p class="cb-warn">Nothing found.</p>';
    const F = [["tier", 0, "All"], ["tier", 1, "Mooks"], ["tier", 2, "Lieutenants"], ["tier", 3, "Mini-bosses"], ["tier", 4, "Bosses"],
      ["hard", 0, "Any"], ["hard", 1, "Standard"], ["hard", 2, "Hardened"]];
    $("cbFilters").innerHTML = F.map(([k, v, t]) =>
      `<button class="btn small ${flt[k] === v ? "on" : ""}" data-f="${k}" data-v="${v}" aria-pressed="${flt[k] === v}">${t}</button>`).join("");
  }
  function card(c) {
    const u = ui[c.uid] || (ui[c.uid] = { loc: "b", mode: "n" });
    const turn = S.turn === c.uid ? "is-turn" : "";
    const ini = `<label class="cb-init">INIT <input type="number" data-init="${c.uid}" value="${c.init ?? ""}" aria-label="Initiative"></label>`;
    if (c.tier === 0) {
      return `<div class="cb-card is-pc ${turn}"><div class="cb-top"><input class="cb-name" data-name="${c.uid}" value="${esc(c.name)}" aria-label="Name"><span class="cb-tier t0">Player</span>${ini}<button class="btn small ghost" data-del="${c.uid}" aria-label="Remove">✕</button></div></div>`;
    }
    const st = state(c);
    const pct = Math.max(0, Math.min(100, (c.hp / c.max) * 100));
    const s = c.s || [];
    const opt = (v, t) => `<option value="${v}"${u.mode === v ? " selected" : ""}>${t}</option>`;
    const spBtn = (k, label) => `<span>${label} <button class="btn small" data-sp="${c.uid}" data-k="${k}" data-d="-1" aria-label="${label} minus 1">−</button><b class="${c[k] < c[k + "0"] ? "abl" : ""}">${c[k]}</b><button class="btn small" data-sp="${c.uid}" data-k="${k}" data-d="1" aria-label="${label} plus 1">+</button></span>`;
    return `<div class="cb-card ${st.k} ${turn}">
      <div class="cb-top"><input class="cb-name" data-name="${c.uid}" value="${esc(c.name)}" aria-label="Name"><span class="cb-tier t${c.tier}">${TIER[c.tier]}</span>${ini}</div>
      <div class="cb-hp"><span class="cb-cur">${c.hp}</span><span class="cb-max">/ ${c.max} HP</span><span class="cb-state">${st.t}</span></div>
      <div class="cb-bar" role="img" aria-label="HP ${c.hp} of ${c.max}"><i style="width:${pct}%"></i><u></u></div>
      <div class="cb-sp">${spBtn("sph", "SP head")}${spBtn("spb", "SP body")}<span>MOVE <b>${s[6] != null ? (c.hp < 1 ? Math.max(1, s[6] - 6) : s[6]) : "—"}</b></span></div>
      <div class="cb-hit">
        <input type="number" min="0" inputmode="numeric" placeholder="dmg" data-dmg="${c.uid}" aria-label="Damage">
        <div class="cb-seg"><button class="btn small ${u.loc === "b" ? "on" : ""}" data-loc="${c.uid}" data-v="b">Body</button><button class="btn small ${u.loc === "h" ? "on" : ""}" data-loc="${c.uid}" data-v="h">Head</button></div>
        <select data-mode="${c.uid}" aria-label="Damage type">${opt("n", "Normal")}${opt("half", "Half SP (melee)")}${opt("ap", "Armor-piercing (SP -2)")}${opt("ignore", "Ignores armour")}</select>
      </div>
      <div class="cb-acts">
        <button class="btn primary" data-hit="${c.uid}">Hit</button>
        <button class="btn" data-heal="${c.uid}" title="Add the entered number to HP">+ HP</button>
        ${c.hp < 1 && !c.dead ? `<button class="btn on" data-ds="${c.uid}">Death save (&lt;${c.ds}${c.pen ? ", +" + c.pen : ""})</button>` : ""}
      </div>
      <details class="cb-more" data-more="${c.uid}" ${openCards.has(c.uid) ? "open" : ""}><summary>Stat block, weapons, notes</summary>
        <div class="cb-stats">${SN.map((n, i) => `<span><b>${n}</b> ${s[i] ?? "—"}</span>`).join("")}<span><b>DS</b> ${c.ds}</span></div>
        ${c.armor ? `<p>Armour: <b>${esc(c.armor)}</b></p>` : ""}
        <div class="cb-wpn">${c.w.map((w, i) => `<button class="btn small" data-w="${c.uid}" data-i="${i}" title="${esc(cInfo(c, i).why)}">${esc(w[0])} <b>${esc(w[1])}</b>${cInfo(c, i).base != null ? ` · hit <b>+${cInfo(c, i).base}</b>` : ""}</button>`).join("")}<button class="btn small" data-ev="${c.uid}" title="${esc(evInfo(c).why)}">Evasion${evInfo(c).base != null ? ` <b>+${evInfo(c).base}</b>` : ""}</button></div>
        <p>Skill bases: <b>${esc(c.skills) || "— add from the book with ✎ in the pregen list"}</b></p>
        ${c.gear ? `<p>Cyberware and gear: <b>${esc(c.gear)}</b></p>` : ""}
        <textarea data-note="${c.uid}" placeholder="Notes: critical injuries, conditions, cover…" aria-label="Notes">${esc(c.note)}</textarea>
        <div class="cb-rowbtn"><button class="btn small" data-full="${c.uid}">Restore fully</button><button class="btn small" data-dup="${c.uid}">Duplicate</button><button class="btn small" data-kill="${c.uid}">${c.dead ? "Revive" : "Mark dead"}</button><button class="btn small ghost" data-del="${c.uid}">Remove</button></div>
      </details></div>`;
  }
  function render() {
    save();
    $("cbRound").textContent = S.round;
    $("cbMook").checked = S.mook;
    $("cbAtk").checked = S.atk !== false;
    $("cbUndo").disabled = !undo.length;
    const list = S.enc.some((c) => c.init != null) ? order() : S.enc;
    $("cbEnc").innerHTML = list.map(card).join("") || '<div class="cb-empty">No one in the fight yet. Add enemies from the pregen list with “+1” or “+3”.</div>';
    $("cbLog").innerHTML = S.log.map((l) => `<li>${l}</li>`).join("") || '<li class="cb-dim">Hits, rolls and round changes show up here.</li>';
    renderLib();
  }
  const dmgInput = (uid) => document.querySelector(`[data-dmg="${uid}"]`);
  function val(uid) { const i = dmgInput(uid); return i && i.value !== "" ? Math.max(0, parseInt(i.value, 10) || 0) : null; }

  /* ------------------------------------------------------------------ view switch */
  function setView(v, silent) {
    const combat = v === "combat";
    document.body.classList.toggle("mode-combat", combat);
    $("combatView").hidden = !combat;
    const b = $("btnCombat");
    b.textContent = combat ? "Sounds" : "Combat";
    b.title = combat ? "Back to the sound pads" : "Combat tracker (Cyberpunk RED)";
    b.classList.toggle("on", combat);
    S.view = v;
    if (!silent) save();
  }

  // The tracker is opt-in: the Combat button only exists once it is switched on in Settings.
  function applyEnabled(silent) {
    const on = S.enabled === true;
    $("btnCombat").hidden = !on;
    setView(on && S.view === "combat" ? "combat" : "sounds", silent);
  }
  function settingsSection(body) {
    const sec = document.createElement("div");
    sec.className = "section";
    sec.innerHTML = `<div class="section-title">Combat tracker</div>
      <label class="cb-check cb-setting"><input type="checkbox" id="sCombat"${S.enabled === true ? " checked" : ""}> Show the Combat tracker (Cyberpunk RED)</label>
      <p class="hint">Adds a Combat button to the top bar: enemy pregens, HP and armour tracking, initiative and attack rolls. Sounds and hotkeys keep working while it is open.</p>`;
    body.appendChild(sec);
    sec.querySelector("#sCombat").addEventListener("change", (e) => { S.enabled = e.target.checked; applyEnabled(); });
  }

  /* ------------------------------------------------------------------ pregen editor */
  let editing = null;
  function editPreset(id) {
    const f = $("cbForm");
    const p = id ? byId(id) : null;
    editing = id || null;
    f.reset();
    $("cbDlgTitle").textContent = p ? "Edit pregen" : "Custom enemy";
    $("cbDlgDel").hidden = !(id && S.custom[id]);
    $("cbDlgDel").textContent = id && PRESETS.find((x) => x.id === id) ? "Restore book version" : "Delete pregen";
    if (p) {
      const s = p.s || [];
      f.name.value = p.name; f.tier.value = p.tier; f.hp.value = p.hp; f.ds.value = p.ds ?? "";
      f.sph.value = p.sph != null ? p.sph : p.sp ?? ""; f.spb.value = p.spb != null ? p.spb : p.sp ?? "";
      f.ref.value = s[1] ?? ""; f.dex.value = s[2] ?? ""; f.move.value = s[6] ?? ""; f.body.value = s[7] ?? "";
      f.weapons.value = (p.w || []).map((w, i) => { const b = wInfo(p, p, i).base; return w[0] + " " + w[1] + (b != null ? " +" + b : ""); }).join("; ");
      f.skills.value = p.skills || ""; f.gear.value = p.gear || "";
    }
    $("cbDlg").showModal();
  }
  function savePreset() {
    const f = $("cbForm");
    const n = (x) => (f[x].value === "" ? null : +f[x].value);
    const old = editing ? byId(editing) : null;
    const s = old && old.s ? old.s.slice() : Array(9).fill(null);
    s[1] = n("ref"); s[2] = n("dex"); s[6] = n("move"); s[7] = n("body");
    const w = f.weapons.value.split(";").map((x) => x.trim()).filter(Boolean).map((x) => {
      const m = /^(.*?)[\s,]+(\d+d\d+)(?:\s*\+\s*(\d+))?$/i.exec(x);
      return m ? [m[1], m[2], m[3] != null ? +m[3] : null] : [x, "", null];
    });
    const id = editing || "my-" + Date.now();
    S.custom[id] = {
      id, name: f.name.value.trim(), tier: +f.tier.value, hard: old ? old.hard : 0, src: old ? old.src : "my", s, sk: old ? old.sk : undefined, np: old ? old.np : 0,
      hp: n("hp") || 1, ds: n("ds") ?? (n("body") || 0), sph: n("sph") || 0, spb: n("spb") || 0,
      armor: old ? old.armor : "", w, skills: f.skills.value.trim(), gear: f.gear.value.trim(),
    };
    render();
  }

  /* ------------------------------------------------------------------ markup + events */
  const HTML = `
  <div class="cb-bar-top">
    <span class="cb-round">Round <b id="cbRound">1</b></span>
    <button class="btn" id="cbInit" title="REF + 1d10 for every enemy">Roll initiative</button>
    <button class="btn primary" id="cbNext">Next turn ▶</button>
    <button class="btn ghost" id="cbUndo" title="Undo the last action">↶ Undo</button>
    <span class="cb-spacer"></span>
    <button class="btn" id="cbAddPc">+ Player</button>
    <label class="cb-check"><input type="checkbox" id="cbMook"> Mooks die at 0 HP</label>
    <label class="cb-check"><input type="checkbox" id="cbAtk"> Roll to hit with damage</label>
    <button class="btn ghost" id="cbClear">Clear fight</button>
  </div>
  <div class="cb-wrap">
    <aside class="cb-lib">
      <h2>Enemy pregens</h2>
      <input type="search" id="cbQ" placeholder="Search: booster, sniper, 40…" aria-label="Search enemies">
      <div class="cb-filters" id="cbFilters"></div>
      <button class="btn" id="cbNew">+ Custom enemy</button>
      <div id="cbLib"></div>
    </aside>
    <div class="cb-main">
      <div id="cbEnc" class="cb-grid"></div>
      <section class="cb-log"><h2>Log</h2><ol id="cbLog"></ol></section>
      <p class="cb-foot">Armour: when damage gets through, that location's SP drops by 1 (armor-piercing: by 2). A head hit doubles the damage that got through. To hit: ranged is REF + weapon skill, melee is DEX + weapon skill; with no skill only the STAT. The base gets + 1d10; a 10 adds another 1d10, a 1 subtracts 1d10; wound penalties are applied. Seriously wounded (under half HP): -2 to actions. Mortally wounded (under 1 HP): -4 to actions, -6 MOVE, death save every turn.</p>
    </div>
  </div>
  <dialog id="cbDlg" class="cb-dlg">
    <form method="dialog" id="cbForm">
      <h2 id="cbDlgTitle">Custom enemy</h2>
      <div class="cb-form">
        <label class="w2">Name<input name="name" required></label>
        <label class="w2">Tier<select name="tier"><option value="1">Mook</option><option value="2">Lieutenant</option><option value="3">Mini-boss</option><option value="4">Boss</option></select></label>
        <label>HP<input name="hp" type="number" min="1" required></label>
        <label>Death save<input name="ds" type="number" min="0"></label>
        <label>SP head<input name="sph" type="number" min="0"></label>
        <label>SP body<input name="spb" type="number" min="0"></label>
        <label>REF<input name="ref" type="number" min="0"></label>
        <label>DEX<input name="dex" type="number" min="0"></label>
        <label>MOVE<input name="move" type="number" min="0"></label>
        <label>BODY<input name="body" type="number" min="0"></label>
        <label class="w4">Weapons, separated by “;”. An attack base can follow the damage: “Very Heavy Pistol 4d6 +10; Rippers 2d6 +11”<input name="weapons"></label>
        <label class="w4">Skill bases<input name="skills" placeholder="Evasion 7, Handgun 10…"></label>
        <label class="w4">Cyberware and gear<textarea name="gear" rows="2"></textarea></label>
      </div>
      <div class="cb-dlg-b">
        <button type="button" class="btn ghost" id="cbDlgDel" hidden>Delete pregen</button>
        <button type="button" class="btn ghost" id="cbDlgCancel">Cancel</button>
        <button type="submit" class="btn primary">Save pregen</button>
      </div>
    </form>
  </dialog>
  <dialog id="cbPc" class="cb-dlg">
    <form method="dialog" id="cbPcForm">
      <h2>Player in the initiative order</h2>
      <div class="cb-form">
        <label class="w2">Name<input name="name" required></label>
        <label class="w2">Initiative (their roll)<input name="init" type="number" required></label>
      </div>
      <div class="cb-dlg-b"><button type="button" class="btn ghost" id="cbPcCancel">Cancel</button><button type="submit" class="btn primary">Add</button></div>
    </form>
  </dialog>`;

  function bind() {
    const enc = $("cbEnc");
    enc.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const D = b.dataset;
      if (D.loc) { ui[D.loc].loc = D.v; const keep = val(D.loc); render(); if (keep != null) dmgInput(D.loc).value = keep; return; }
      if (D.hit) { const c = find(D.hit), v = val(D.hit); if (v == null) return dmgInput(D.hit).focus(); return applyHit(c, v, ui[c.uid].loc, ui[c.uid].mode); }
      if (D.heal) { const c = find(D.heal), v = val(D.heal); if (v == null) return dmgInput(D.heal).focus(); snap(); c.hp += v; after(c); log(`<b>${esc(c.name)}</b>: +${v} HP`); return render(); }
      if (D.sp) { const c = find(D.sp); snap(); c[D.k] = Math.max(0, c[D.k] + +D.d); return render(); }
      if (D.ds) return deathSave(find(D.ds));
      if (D.w) return rollWeapon(find(D.w), +D.i);
      if (D.ev) return rollEvasion(find(D.ev));
      if (D.full) { const c = find(D.full); snap(); c.hp = c.max; c.sph = c.sph0; c.spb = c.spb0; c.pen = 0; c.dead = false; return render(); }
      if (D.dup) { const c = find(D.dup); snap(); const n = JSON.parse(JSON.stringify(c)); n.uid = S.seq++; n.name = c.name + " (copy)"; S.enc.push(n); return render(); }
      if (D.kill) { const c = find(D.kill); snap(); c.dead = !c.dead; if (!c.dead && c.hp < 1) c.hp = 1; return render(); }
      if (D.del) { snap(); S.enc = S.enc.filter((c) => c.uid !== +D.del); if (S.turn === +D.del) S.turn = null; return render(); }
    });
    enc.addEventListener("change", (e) => {
      const D = e.target.dataset;
      if (D.mode) ui[D.mode].mode = e.target.value;
      if (D.name) { find(D.name).name = e.target.value; save(); }
      if (D.note) { find(D.note).note = e.target.value; save(); }
      if (D.init) { find(D.init).init = e.target.value === "" ? null : +e.target.value; render(); }
    });
    enc.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || !e.target.dataset.dmg) return;
      e.preventDefault();
      const c = find(e.target.dataset.dmg), v = val(c.uid);
      if (v != null) applyHit(c, v, ui[c.uid].loc, ui[c.uid].mode);
    });
    enc.addEventListener("toggle", (e) => {
      const u = e.target.dataset && e.target.dataset.more;
      if (u) { if (e.target.open) openCards.add(+u); else openCards.delete(+u); }
    }, true);

    $("cbLib").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.add) addFromPreset(b.dataset.add, +b.dataset.n);
      if (b.dataset.edit) editPreset(b.dataset.edit);
    });
    $("cbFilters").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; flt[b.dataset.f] = +b.dataset.v; renderLib(); });
    $("cbQ").addEventListener("input", (e) => { flt.q = e.target.value; renderLib(); });
    $("cbInit").addEventListener("click", rollInit);
    $("cbNext").addEventListener("click", nextTurn);
    $("cbUndo").addEventListener("click", () => { const j = undo.pop(); if (!j) return; Object.assign(S, JSON.parse(j)); log("Last action undone"); render(); });
    $("cbMook").addEventListener("change", (e) => { S.mook = e.target.checked; save(); });
    $("cbAtk").addEventListener("change", (e) => { S.atk = e.target.checked; save(); });
    let armed = false;
    $("cbClear").addEventListener("click", () => {
      const b = $("cbClear");
      if (!armed) { armed = true; b.textContent = "Really clear?"; setTimeout(() => { armed = false; b.textContent = "Clear fight"; }, 3000); return; }
      snap(); S.enc = []; S.round = 1; S.turn = null; S.log = []; armed = false; b.textContent = "Clear fight"; render();
    });
    $("cbNew").addEventListener("click", () => editPreset(null));
    $("cbDlgCancel").addEventListener("click", () => $("cbDlg").close());
    $("cbDlgDel").addEventListener("click", () => { delete S.custom[editing]; $("cbDlg").close(); render(); });
    $("cbForm").addEventListener("submit", savePreset);
    $("cbAddPc").addEventListener("click", () => { $("cbPcForm").reset(); $("cbPc").showModal(); });
    $("cbPcCancel").addEventListener("click", () => $("cbPc").close());
    $("cbPcForm").addEventListener("submit", () => {
      const g = $("cbPcForm");
      snap();
      S.enc.push({ uid: S.seq++, pid: null, name: g.name.value.trim(), tier: 0, init: +g.init.value, hp: 1, max: 1, dead: false, w: [], s: [] });
      render();
    });
    $("btnCombat").addEventListener("click", () => setView(S.view === "combat" ? "sounds" : "combat"));
    document.addEventListener("gmsb:settings", (e) => settingsSection(e.detail));
  }

  function start() {
    $("combatView").innerHTML = HTML;
    bind();
    render();
    // The desktop app injects its API a moment after the page loads.
    if (window.pywebview && window.pywebview.api) load();
    else {
      window.addEventListener("pywebviewready", load, { once: true });
      setTimeout(() => { if (!loaded) load(); }, 3000);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
