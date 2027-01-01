/* Supermarket Anomaly. All art and sound are generated locally. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const money = n => new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(n) + " €";
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[rand(0, a.length - 1)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SAVE = "sa.save.v1", PREF = "sa.settings.v1";
  let fpReady = false;
  const defaults = { music: 22, ambience: 45, effects: 55, grain: true, intensity: 35, crt: true, vfx: true, calm: true, shake: false };
  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (_) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { toast(T("Lokales Speichern ist nicht verfügbar.","Local saving is unavailable.")); return false; }
  }
  const prefs = Object.assign({}, defaults, read(PREF, {}));
  const PRODUCTS = [
    ["Milch", 3, "#a9b5ad"], ["Brot", 5, "#a18456"], ["Wasser", 2, "#68818a"],
    ["Cola", 3, "#945d49"], ["Chips", 4, "#a18a4d"], ["Äpfel", 4, "#8d6048"],
    ["Bananen", 3, "#a49b57"], ["Nudeln", 4, "#aa9564"], ["Bohnen", 3, "#777e61"],
    ["Schokolade", 5, "#795445"], ["Kaffee", 8, "#6b5b4b"], ["Papier", 6, "#b1ab96"],
    ["Käse", 7, "#b09c60"], ["Fleisch", 9, "#956e5d"], ["Tiefkühlkost", 8, "#718585"],
    ["Feinkost", 12, "#8b7854"], ["Vorratspaket", 18, "#898362"]
  ].map(([name, price, color]) => ({ name, price, color }));
  const UPGRADES = [
    ["Ordnung im Laden", "Entfernt Spinnweben und erneuert die Regale.", 20, "shelves"],
    ["Neonservice", "Repariert die Leuchten. Anomalien bleiben erkennbar, mit ruhigerem Lichtsignal.", 45, "lights"],
    ["Neue Bodenplatten", "Erneuert den Boden und hebt die Ladenqualität.", 75, "floor"],
    ["Wandrenovierung", "Erneuert die Wände und steigert den Verkaufserlös um 10 %.", 110, "walls"],
    ["Breiter Scanner", "Vergrößert die Scanfläche. Produkte müssen weiterhin einzeln gezogen werden.", 60, "scanner"],
    ["Prüflampe", "Vergrößert die Ausweisansicht und zeigt die Prüfziffer separat.", 90, "lamp"],
    ["Hundetraining", "Verlängert das Warnsignal des Hundes und verstärkt den Ton.", 120, "dog"],
    ["Sortiment I", "Schaltet Feinkost frei und erhöht die Verkaufserlöse um 20 %.", 160, "stock"],
    ["Kassenumbau", "Erneuert die Kasse und erhöht die Verkaufserlöse um 20 %.", 220, "register"],
    ["Neue Verkaufsfläche", "Erweitert den Laden um ein Regal und erhöht die Verkaufserlöse um 35 %.", 350, "area"],
    ["Großhandel", "Schaltet Vorratspakete frei und erhöht die Verkaufserlöse um 50 %.", 500, "wholesale"]
  ].map(([name, desc, cost, id]) => ({ name, desc, cost, id }));
  const BANNED = ["Thomas Berger", "Markus Weber", "Anna Fischer", "Elias Schneider", "Unbekannter Besucher 04"];
  const FIRST = ["Marta", "Paul", "Nora", "Felix", "Greta", "Lena", "Otto", "Mila", "Jonas", "Eva", "Karl", "Ida", "Ben", "Hanna", "Ruth", "Emil"];
  const LAST = ["Klein", "Wolf", "Bauer", "Lang", "Koch", "Winter", "Brandt", "Keller", "Vogel", "Sommer", "Frank", "Lorenz"];
  const TYPES = ["Rentner", "Pendlerin", "Arbeiter", "Postbotin", "Reisender", "Studentin", "Gärtner", "Verkäuferin", "Fahrer", "Schneiderin", "Wanderer", "Bürokraft", "Elternteil", "Nachbar", "Besucherin"];
  // Four independent, reliable signals: document, list, dog, light.
  const ANOMALIES = Array.from({ length: 15 }, (_, i) => ({
    mask: i + 1, type: TYPES[i], lean: (i % 5 - 2) * .035, still: i % 3 === 0
  }));
  function checksum(n) { return (String(n).split("").reduce((s, d, i) => s + Number(d) * (i % 2 + 1), 0) % 10); }
  function makeCustomer(anomaly, forcedMask) {
    const type = anomaly ? pick(ANOMALIES) : null;
    const mask = anomaly ? (forcedMask || type.mask) : 0;
    const name = mask & 2 ? pick(bannedList()) : pick(FIRST) + " " + pick(LAST);
    const seed = rand(100, 99999), serial = rand(100000, 999999);
    const day = rand(1, 28), month = rand(1, 12), year = rand(1950, 2003);
    const id = String(serial) + String((checksum(serial) + ((mask & 1) ? 1 : 0)) % 10);
    const portrait = (mask & 1) && seed % 2 ? seed + 17 : seed;
    const count = rand(2, 4 + Math.min(3, Math.floor(state.day / 5)));
    const available = state.upgrades.includes("wholesale") ? 17 : state.upgrades.includes("stock") ? 16 : 15;
    return {
      anomaly, mask, name, seed, portrait, id, valid: !(mask & 1),
      birth: String(day).padStart(2, "0") + "." + String(month).padStart(2, "0") + "." + year,
      lean: type ? type.lean : 0, still: type ? type.still : false,
      items: Array.from({ length: count }, () => rand(0, available - 1))
    };
  }
  function fresh() {
    return { version: 1, day: 1, money: 0, upgrades: [], achievements: [], milestones: [], tutorial: false,
      phase: "tutorial", tutorialStep: 0, queue: [], index: 0, scanned: [], report: null, finished: false,
      stats: { sales: 0, catches: 0 } };
  }
  let state = fresh(), screen = "lobby", modal = "", toastTimer = 0;
  function save() { write(SAVE, state); }
  function validSave() {
    const s = read(SAVE, null);
    return s && s.version === 1 && Number.isFinite(s.money) && Number.isInteger(s.day) &&
      Array.isArray(s.upgrades) && Array.isArray(s.queue) && Array.isArray(s.scanned) &&
      ["tutorial", "day", "report", "upgrade", "ending"].includes(s.phase) ? s : null;
  }
  function toast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 3000);
  }
  function bannedList() { return BANNED.concat(state.day >= 8 ? ["Iris Falk"] : [], state.day >= 16 ? ["Lennart Grau"] : []); }
  function lobby() {
    screen = "lobby"; closeModal(); $("lobby").hidden = false; $("hud").hidden = true; $("console").hidden = true;
    $("continue").disabled = !validSave();
  }
  function showModal(title, eyebrow, html) {
    modal = title;
    $("dialog").innerHTML = '<div class="eyebrow">' + esc(eyebrow) + '</div><h2 id="dialogTitle">' + esc(title) + '</h2>' + html;
    $("overlay").hidden = false; $("dialog").focus();
  }
  function closeModal() { modal = ""; $("overlay").hidden = true; }
  function button(label, action, cls = "") {
    return '<button class="' + cls + '" data-action="' + action + '">' + label + '</button>';
  }
  function multiplier() {
    return (1 + Math.min(8, (state.day - 1) * .12)) *
      (1 + (state.upgrades.includes("walls") ? .1 : 0) + (state.upgrades.includes("stock") ? .2 : 0) +
      (state.upgrades.includes("register") ? .2 : 0) + (state.upgrades.includes("area") ? .35 : 0) +
      (state.upgrades.includes("wholesale") ? .5 : 0));
  }
  function portrait(canvas, seed) {
    const ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
    const poly = (pts, col) => {
      ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h));
      ctx.closePath(); ctx.fill();
    };
    const skin = ["#a58a72", "#8d715c", "#b99c80", "#79604f"][seed % 4];
    const hair = ["#30291f", "#514638", "#24231d", "#777263"][Math.floor(seed / 4) % 4];
    ctx.fillStyle = "#555748"; ctx.fillRect(0, 0, w, h);
    poly([[.05,1],[.14,.79],[.39,.67],[.65,.67],[.89,.8],[.97,1]], "#41483b");
    poly([[.31,.27],[.42,.14],[.64,.18],[.73,.34],[.68,.64],[.51,.77],[.33,.63]], skin);
    poly([[.51,.25],[.72,.34],[.68,.64],[.51,.77],[.55,.48]], "#806b57");
    poly([[.29,.38],[.29,.22],[.42,.12],[.62,.13],[.74,.26],[.71,.39],[.57,.25],[.40,.30]], hair);
    if (seed % 3 === 0) poly([[.29,.29],[.24,.57],[.31,.77],[.36,.56]], hair);
    poly([[.35,.43],[.46,.42],[.44,.45],[.36,.46]], "#393126");
    poly([[.56,.42],[.67,.43],[.65,.46],[.57,.45]], "#393126");
    poly([[.5,.43],[.46,.56],[.54,.56]], "#795e4e");
    poly([[.42,.62],[.57,.61],[.52,.64],[.46,.64]], "#594137");
  }
  const ACHIEVEMENTS = [
    ["sale", "Erster Verkauf", s => (s.stats?.sales || 0) >= 1],
    ["watch", "Aufmerksam", s => (s.stats?.catches || 0) >= 1],
    ["veteran", "Wachsamer Dienst", s => (s.stats?.catches || 0) >= 10],
    ["renovated", "Wiedereröffnung", s => s.upgrades.length >= 1],
    ["complete", "Neuer Laden", s => s.upgrades.length === UPGRADES.length],
    ["home", "Ein goldenes Versprechen", s => Boolean(s.fp?.story?.treat)]
  ];
  function checkAchievements() {
    if (!Array.isArray(state.achievements)) state.achievements = [];
    for (const [id, name, test] of ACHIEVEMENTS) {
      if (!state.achievements.includes(id) && test(state)) {
        state.achievements.push(id);
        const en={sale:"First sale",watch:"Alert",veteran:"Watchful duty",renovated:"Reopening",complete:"New store",home:"A home"};
        setTimeout(() => toast(T("Erfolg","Achievement")+" · "+T(name,en[id]||name)), 2200);
      }
    }
  }
  // Sound buses and short synthesized effects. Audio starts only on user input.
  let audio = null, buses = null, musicTimer = null, noteIndex = 0, musicSpeakers=[], ambientSources=[];
  function startAudio() {
    try {
      if (!audio) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audio = new AudioContext();
        buses = {};
        ["music", "ambience", "effects"].forEach(k => {
          buses[k] = audio.createGain(); buses[k].connect(audio.destination);
        });
        applyAudio();
        const hum = audio.createOscillator(), hum2 = audio.createOscillator();
        const level = audio.createGain(); level.gain.value = .025;
        hum.type = "sine"; hum.frequency.value = 49;
        hum2.type = "triangle"; hum2.frequency.value = 98.4;
        hum.connect(level); hum2.connect(level); level.connect(buses.ambience); hum.start(); hum2.start();
        const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0, prev = 0; i < data.length; i++) {
          prev = (prev + .02 * (Math.random() * 2 - 1)) / 1.02; data[i] = prev * 2;
        }
        const noise = audio.createBufferSource(), gain = audio.createGain();
        noise.buffer = buffer; noise.loop = true; gain.gain.value = .045;
        noise.connect(gain); gain.connect(buses.ambience); noise.start();
        fpSpeakerInit();
        musicTimer = setInterval(fpMusicTick, 390); fpMusicTick();
      }
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch (_) { /* Audio is optional when unavailable in the browser. */ }
  }
  function fpSpeakerInit() {
    if (!audio || !buses) return;
    musicSpeakers=[[-5,-4],[4,-4]].map(([x,z])=>{
      const filter=audio.createBiquadFilter(); filter.type="bandpass"; filter.frequency.value=1050; filter.Q.value=.55;
      const grit=audio.createWaveShaper(), curve=new Float32Array(256);
      for (let i=0;i<curve.length;i++) { const v=i*2/(curve.length-1)-1; curve[i]=Math.tanh(v*1.7); }
      grit.curve=curve;
      const gain=audio.createGain(), pan=audio.createStereoPanner?audio.createStereoPanner():null;
      filter.connect(grit); grit.connect(gain);
      if (pan) { gain.connect(pan); pan.connect(buses.music); } else gain.connect(buses.music);
      return {x,z,filter,gain,pan};
    });
    ambientSources=[[6.3,-2.3,58,.045],[-3,0,100,.020],[-1.6,10,75,.015]].map(([x,z,hz,level])=>{
      const osc=audio.createOscillator(),gain=audio.createGain(),pan=audio.createStereoPanner?audio.createStereoPanner():null;
      osc.type="triangle"; osc.frequency.value=hz; osc.connect(gain);
      if (pan) { gain.connect(pan); pan.connect(buses.ambience); } else gain.connect(buses.ambience);
      osc.start(); return {x,z,level,gain,pan};
    });
  }
  function fpMusicTick() {
    if (!audio || audio.state!=="running" || !musicSpeakers.length) return;
    const f=state.fp, x=screen==="game"&&f?f.x:5.5,z=screen==="game"&&f?f.z:5.2,yaw=screen==="game"&&f?f.yaw:-.55;
    const strange=screen==="game" && Boolean(state.queue[state.index]?.anomaly);
    for (const s of ambientSources) {
      const dx=s.x-x,dz=s.z-z,dist=Math.hypot(dx,dz);
      s.gain.gain.setTargetAtTime(s.level/Math.max(1,dist*.65),audio.currentTime,.15);
      if (s.pan) s.pan.pan.setTargetAtTime(clamp((dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(1,dist),-1,1),audio.currentTime,.15);
    }
    const chords=[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]];
    const pattern=[0,2,1,3,2,1,2,0], beat=noteIndex++, chord=chords[Math.floor(beat/16)%4];
    for (const s of musicSpeakers) {
      const dx=s.x-x,dz=s.z-z,dist=Math.hypot(dx,dz);
      s.gain.gain.setTargetAtTime(.035/Math.max(1,dist*.23),audio.currentTime,.12);
      if (s.pan) s.pan.pan.setTargetAtTime(clamp((dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(1,dist),-1,1),audio.currentTime,.12);
      if ((strange && beat%5===0) || beat%47===39) continue;
      const note=chord[pattern[beat%8]]+(beat%8===0?-12:0);
      const freq=440*Math.pow(2,(note-69)/12)*(strange ? .966 : 1);
      const osc=audio.createOscillator(), amp=audio.createGain(), t=audio.currentTime;
      osc.type=beat%4===0?"triangle":"sine"; osc.frequency.value=freq*(s.x<0?1:1.002);
      amp.gain.setValueAtTime(.0001,t); amp.gain.exponentialRampToValueAtTime(.45,t+.025);
      amp.gain.exponentialRampToValueAtTime(.0001,t+(strange ? .52 : .32));
      osc.connect(amp); amp.connect(s.filter); osc.start(t); osc.stop(t+.55);
    }
  }
  function applyAudio() {
    if (!buses) return;
    Object.keys(buses).forEach(k => { buses[k].gain.value = clamp(Number(prefs[k]) || 0, 0, 100) / 100; });
  }
  function tone(freq, duration, volume, bus, type = "sine", endFreq = freq) {
    if (!audio || !buses || audio.state !== "running") return;
    const t = audio.currentTime, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + duration);
    gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain); gain.connect(buses[bus]); osc.start(t); osc.stop(t + duration + .02);
  }
  function sound(kind) {
    if (kind === "scan") tone(1050, .11, .13, "effects");
    if (kind === "cash") { tone(660, .18, .10, "effects"); tone(880, .28, .06, "effects"); }
    if (kind === "gate") { tone(190, .34, .12, "effects", 74); tone(320, .2, .06, "effects", 180); }
    if (kind === "growl") tone(76, .9, state.upgrades.includes("dog") ? .18 : .12, "effects", "sawtooth", 43);
    if (kind === "creak") tone(140, .8, .045, "ambience", "triangle", 65);
  }
  function applyVisual() {
    $("grain").hidden = !prefs.grain;
    $("grain").style.opacity = String(clamp(prefs.intensity, 0, 100) / 100 * .48);
    $("crt").hidden = !prefs.crt;
  }
  // A small painter's renderer. Geometry is authored in world coordinates (x, height, z).
  const world = $("world"), ctx = world.getContext("2d");
  let faces=[], staticFaces=[];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const channel = v => Math.round(clamp(v * k, 0, 255));
    return "rgb(" + [channel(n >> 16), channel((n >> 8) & 255), channel(n & 255)].join(",") + ")";
  }
  function face(points, color, label) { faces.push({ points, color, label }); }
  function line(points, color, width = 1) { faces.push({ points, color, line: width }); }
  function box(x, y, z, w, h, d, col) {
    const a=[x-w/2,y,z-d/2], b=[x+w/2,y,z-d/2], c=[x+w/2,y,z+d/2], e=[x-w/2,y,z+d/2];
    const A=[a[0],y+h,a[2]], B=[b[0],y+h,b[2]], C=[c[0],y+h,c[2]], E=[e[0],y+h,e[2]];
    face([a,b,B,A], shade(col,.56)); face([b,c,C,B], shade(col,.77));
    face([c,e,E,C], shade(col,.91)); face([e,a,A,E], shade(col,.62));
    face([A,B,C,E], shade(col,1.16));
  }
  function tapered(x,y,z, w,d, Wd,Dd,h,col, shift=0) {
    const lower = [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
    const upper = [[x-Wd/2+shift,y+h,z-Dd/2],[x+Wd/2+shift,y+h,z-Dd/2],
      [x+Wd/2+shift,y+h,z+Dd/2],[x-Wd/2+shift,y+h,z+Dd/2]];
    [.56,.77,.91,.62].forEach((k,i) => face([lower[i],lower[(i+1)%4],upper[(i+1)%4],upper[i]],shade(col,k)));
    face(upper,shade(col,1.12));
  }
  function head(x,y,z,col,hair,seed,lean=0) {
    tapered(x,y,z,.27,.25,.38,.32,.19,col,lean);
    tapered(x+lean,y+.19,z,.38,.32,.29,.26,.16,col);
    tapered(x+lean,y+.30,z,.39,.33,.23,.24,.10,hair);
    if (seed % 3 === 0) box(x+lean-.18,y+.09,z-.04,.06,.24,.27,hair);
    box(x+lean-.085,y+.19,z+.162,.064,.023,.012,"#383027");
    box(x+lean+.085,y+.19,z+.162,.064,.023,.012,"#383027");
    box(x+lean,y+.09,z+.155,.10,.018,.012,"#67483c");
  }
  function person(x,z,c,t,waiting=false,pose="",look=null) {
    const seed = c.seed, skin = c.skin || ["#ae9277","#8d715c","#b99c80","#79604f"][seed%4];
    const hair = c.hair || ["#30291f","#514638","#24231d","#777263"][Math.floor(seed/4)%4];
    const coat = c.coat || ["#515b49","#69604d","#63534a","#454f51","#71674e","#574d48","#555c59"][seed%7];
    const walk = waiting || c.still ? 0 : Math.sin(t * 5 + seed) * .095;
    face([[x-.35,.015,z-.22],[x+.36,.015,z-.2],[x+.42,.015,z+.25],[x-.4,.015,z+.27]], "#29291f");
    box(x-.14,.03,z+walk,.20,.16,.34,"#333329"); box(x+.14,.03,z-walk,.20,.16,.34,"#333329");
    tapered(x-.13,.17,z+walk,.18,.22,.21,.23,.68,"#45483b");
    tapered(x+.13,.17,z-walk,.18,.22,.21,.23,.68,"#45483b");
    tapered(x,.82,z,.43,.28,.59,.32,.49,coat,c.lean || 0);
    tapered(x+(c.lean||0),1.31,z,.59,.32,.42,.26,.12,coat);
    const arm = seed%4 === 0 ? .50 : .45;
    tapered(x-.34,.86,z-walk*.75,.15,.22,.18,.25,arm,coat);
    if (pose==="impatient" && Math.sin(t*2.7+seed)>0) {
      tapered(x+.36,1.10,z+.08,.15,.20,.16,.20,.23,coat);
      box(x+.36,1.03,z+.22,.14,.15,.17,skin);
    } else if (pose==="browse" || pose==="pay") {
      tapered(x+.36,1.10,z+.15,.15,.20,.16,.20,.23,coat);
      box(x+.36,1.03,z+.30,.14,.15,.17,skin);
    } else {
      tapered(x+.34,.86,z+walk*.75,.15,.22,.18,.25,arm,coat);
      box(x+.34,.72,z+walk*.75,.14,.18,.17,skin);
    }
    box(x-.34,.72,z-walk*.75,.14,.18,.17,skin);
    const hstart=faces.length;
    head(x+(c.lean||0),1.41,z,skin,hair,seed,(c.lean||0)*.4);
    const glance=look!==null ? clamp(look,-.72,.72) : c.anomaly && c.seed%3===0 ? Math.sin(t*.65)*.32 : Math.sin(t*.85+seed)*.06;
    for (let j=hstart;j<faces.length;j++) faces[j].points=faces[j].points.map(p=>{
      const dx=p[0]-x,dz=p[2]-z;
      return [x+dx*Math.cos(glance)+dz*Math.sin(glance),p[1],z-dx*Math.sin(glance)+dz*Math.cos(glance)];
    });
    if (seed%4 === 1) box(x,1.10,z+.17,.07,.27,.025,"#837758");
  }
  const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x);};
  function buildStore() {
    faces = [];
    const has = id => state.upgrades.includes(id);
    const floor = has("floor") ? "#666854" : "#555440";
    box(0,-.23,0,14.2,.22,12.2,"#292a21");
    for (let i=0;i<14;i++) for (let j=0;j<12;j++) {
      const x=-7+i, z=-6+j, k=hash(i*19+j);
      face([[x,0,z],[x+.985,0,z],[x+.985,0,z+.985],[x,0,z+.985]],shade(floor,.71+k*.24));
      if (!has("floor") && k<.13) line([[x+.12,.012,z+.22],[x+.46,.012,z+.48],[x+.68,.012,z+.41],[x+.92,.012,z+.85]],"#34372a",1);
    }
    const wall=has("walls") ? "#777762" : "#66634d";
    for (let i=0;i<14;i++) {
      const x=-7+i;
      if (state.fp && x>=-2 && x<1) {
        face([[x,3.35,-6],[x+1,3.35,-6],[x+1,4.2,-6],[x,4.2,-6]],shade(wall,.78));
        continue;
      }
      face([[x,0,-6],[x+1,0,-6],[x+1,4.2,-6],[x,4.2,-6]],shade(wall,.72+hash(i)*.10));
      face([[x,.08,-5.98],[x+1,.08,-5.98],[x+1,1.12,-5.98],[x,1.12,-5.98]],"#3d4435");
      line([[x,1.12,-5.96],[x+1,1.12,-5.96]],"#82806a",2);
    }
    for (let j=0;j<12;j++) {
      const z=-6+j;
      face([[-7,0,z],[-7,0,z+1],[-7,4.2,z+1],[-7,4.2,z]],shade(wall,.58+hash(j+33)*.08));
      face([[-6.98,0,z],[-6.98,0,z+1],[-6.98,1.12,z+1],[-6.98,1.12,z]],"#373e30");
    }
    // Glazing, frames, distant tree silhouettes and the entrance.
    for (const x of [-6.6,-4.7,1.8,3.8]) {
      face([[x,1.36,-5.94],[x+1.65,1.36,-5.94],[x+1.65,3.48,-5.94],[x,3.48,-5.94]],"#202a26");
      for (let n=0;n<3;n++) {
        const q=x+.12+n*.5, h=2.1+hash(n+x)*.65;
        face([[q,1.4,-5.92],[q+.45,1.4,-5.92],[q+.22,h+.45,-5.92]],"#18211d");
      }
      line([[x,1.36,-5.9],[x,3.48,-5.9],[x+1.65,3.48,-5.9],[x+1.65,1.36,-5.9],[x,1.36,-5.9]],"#77745a",3);
      line([[x+.83,1.36,-5.89],[x+.83,3.48,-5.89]],"#575745",2);
    }
    if (!state.fp) face([[-1.95,0,-5.92],[.95,0,-5.92],[.95,3.35,-5.92],[-1.95,3.35,-5.92]],"#242e28");
    line([[-1.95,0,-5.9],[-1.95,3.35,-5.9],[.95,3.35,-5.9],[.95,0,-5.9]],"#77745c",4);
    line([[-.5,0,-5.89],[-.5,3.3,-5.89]],"#66644e",3);
    face([[-2.25,3.48,-5.86],[1.3,3.48,-5.86],[1.3,4.03,-5.86],[-2.25,4.03,-5.86]],"#252b20",
      { text:"MARKT  /  04", color:"#b3a878" });
    const shelfXs=state.fp ? shelfX.slice(0,extraShelf()?4:3) : has("area")?[-4.7,-1.7,1.3,4.3]:[-4.6,-.9,3.1];
    for (const [shelfIndex,x] of shelfXs.entries()) {
      const z=-2.45, metal=has("shelves")?"#696b56":"#555342";
      const drawn={};
      for (const dz of [-2,2]) for (const dx of [-.42,.42]) box(x+dx,0,z+dz,.09,2.25,.09,metal);
      for (let level=0;level<4;level++) {
        const y=.18+level*.59; box(x,y,z,1.02,.08,4.15,metal);
        for (let j=0;j<(state.fp?15:9);j++) {
          const v=hash(x*33+level*14+j);
          if (!state.fp && v < (has("shelves") ? .08 : .28)) continue;
          const itemIndex=state.fp ? (shelfIndex===3?15+(j%2):shelfIndex*5+j%5) : (j+level*3+Math.round(Math.abs(x)*2))%15;
          if (state.fp) {
            drawn[itemIndex]=(drawn[itemIndex]||0)+1;
            if (drawn[itemIndex]>state.fp.shelves[itemIndex]) continue;
          }
          const p=PRODUCTS[itemIndex];
          box(x+.12,y+.08,z-1.78+j*(state.fp ? .255 : .43),.48,.26+v*.19,state.fp ? .23 : .28,p.color);
        }
      }
    }
    // Hanging fluorescent fittings and pool of light.
    for (const x of [-4,0,4]) {
      line([[x,4.25,-2.8],[x,3.95,-2.8]],"#595b47",2);
      box(x,3.86,-2.1,.38,.12,3.1,"#575a47");
      face([[x-.13,3.85,-3.55],[x+.13,3.85,-3.55],[x+.13,3.85,-.65],[x-.13,3.85,-.65]],has("lights")?"#c5b88a":"#a59c71");
    }
    const counter=has("register")?"#656451":"#514b36";
    box(.5,0,3.65,4.7,.91,1.28,counter);
    box(.5,.91,3.65,4.9,.12,1.38,"#777054");
    box(-.05,1.035,3.65,2.75,.035,1.0,"#34372d");
    for (let i=0;i<9;i++) line([[-1.33+i*.32,1.075,3.19],[-1.33+i*.32,1.075,4.1]],"#484a3b",1);
    box(2.15,1.04,3.8,.64,.24,.65,"#3d4132");
    box(2.15,1.27,3.76,.51,.42,.12,"#4d503d");
    face([[1.94,1.31,3.83],[2.36,1.31,3.83],[2.36,1.62,3.83],[1.94,1.62,3.83]],"#8b9167");
    box(-1.65,1.04,3.72,.44,.12,.39,"#4f5140");
    if (!has("shelves")) {
      for (const x of [-6.8,6.6]) {
        for (let n=0;n<5;n++) {
          line([[x,4.05,-5.85],[x+(x<0?1:-1)*n*.22,4.05-n*.14,-5.84]],"#8a8568",1);
        }
        for (let n=1;n<4;n++) {
          const a=n*.16, s=x<0?1:-1;
          line([[x+s*a,4.05,-5.83],[x+s*a*.75,3.95-a*.25,-5.83],[x,4.05-a*.65,-5.83]],"#777359",1);
        }
      }
    }
    if (state.fp) fpBuildRooms();
    staticFaces=faces; faces=[];
  }
  const grain=$("grain"), gx=grain.getContext("2d");
  grain.width=320; grain.height=180;
  const pixels=gx.createImageData(grain.width,grain.height);
  let grainAt=0;
  function grainFrame(now) {
    if (prefs.grain && now-grainAt>(prefs.calm ? 300 : 90)) {
      grainAt=now;
      const d=pixels.data;
      for (let i=0;i<d.length;i+=4) {
        const v=prefs.calm ? 105+(Math.random()*45|0) : Math.random()*255|0;
        d[i]=v; d[i+1]=v; d[i+2]=v; d[i+3]=255;
      }
      gx.putImageData(pixels,0,0);
    }
    requestAnimationFrame(grainFrame);
  }
  // Reduced-flicker mode uses low-contrast, slower grain updates.
  for (let i=0;i<pixels.data.length;i+=4) {
    const v=Math.random()*255|0;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v; pixels.data[i+3]=255;
  }
  gx.putImageData(pixels,0,0);
  // First-person extension. Existing customers, upgrades, audio and save keys are retained.
  const WORDS = {
    tagline:["Die Nachtschicht hat begonnen.","The night shift has begun."],
    play:["SPIELEN","PLAY"], resumeGame:["WEITERSPIELEN","CONTINUE"], settings:["EINSTELLUNGEN","SETTINGS"],
    exit:["SPIEL VERLASSEN","EXIT GAME"], archive:["ARCHIV 04 / WALDSTRASSE","ARCHIVE 04 / FOREST ROAD"],
    local:["LOKALE SPIELAKTE","LOCAL GAME FILE"], branch:["FILIALE 04 / NACHTDIENST","BRANCH 04 / NIGHT SHIFT"],
    home:["HAUS FÜR MUTTER","A HOME FOR MOTHER"], pause:["PAUSE","PAUSE"], day:["Tag","Day"],
    prep:["Vorbereitung","Preparation"], open:["Laden geöffnet","Store open"], closed:["Laden geschlossen","Store closed"],
    report:["TAGESBERICHT","DAILY REPORT"], next:["NÄCHSTER TAG","NEXT DAY"], back:["ZURÜCK","BACK"],
    close:["SCHLIESSEN","CLOSE"], continue:["FORTSETZEN","RESUME"], lobby:["ZUR LOBBY","MAIN MENU"],
    newGame:["Neues Spiel","New game"], replace:["Ein neues Spiel ersetzt den vorhandenen Spielstand.","A new game replaces the existing save."],
    confirm:["NEU BEGINNEN","START NEW"], cancel:["ABBRECHEN","CANCEL"], ended:["Sitzung beendet","Session ended"],
    exitText:["Du kannst diesen Tab schließen. Dein Spielstand bleibt gespeichert.","You may close this tab. Your progress is saved."],
    saved:["Fortschritt lokal gespeichert.","Progress saved locally."], achievements:["ERFOLGE","ACHIEVEMENTS"],
    language:["Sprache","Language"], audio:["AUDIO","AUDIO"], music:["Musiklautstärke","Music volume"],
    ambience:["Umgebungssound","Ambience"], effects:["Soundeffekte","Sound effects"], graphics:["GRAFIK UND EFFEKTE","GRAPHICS AND EFFECTS"],
    grain:["Bildrauschen","Film grain"], intensity:["Rauschintensität","Grain intensity"], crt:["CRT-Effekt","CRT effect"],
    vfx:["Atmosphärische Effekte","Atmospheric effects"], calm:["Flackern reduzieren","Reduce flicker"],
    shake:["Bildschirmerschütterung","Screen shake"], fullscreen:["VOLLBILD","FULLSCREEN"], windowed:["VOLLBILD BEENDEN","EXIT FULLSCREEN"],
    unavailable:["Vollbild ist hier nicht verfügbar.","Fullscreen is unavailable here."], storageError:["Lokales Speichern ist nicht verfügbar.","Local saving is unavailable."],
    interact:["INTERAGIEREN","INTERACT"], look:["UMSEHEN","LOOK"], run:["RENNEN","RUN"], mouse:["Maus","Mouse"],
    click:["Klicken zum Umsehen","Click to look"], controls:["WASD · Maus · E · Shift · Esc","WASD · Mouse · E · Shift · Esc"],
    badge:["ZUTRITTSKARTE AUFNEHMEN","PICK UP ACCESS CARD"], computer:["COMPUTER BENUTZEN","USE COMPUTER"],
    box:["KARTON AUFHEBEN","PICK UP BOX"], shelf:["REGAL AUFFÜLLEN","RESTOCK SHELF"], door:["TÜR BEDIENEN","USE DOOR"],
    openStore:["LADEN ÖFFNEN","OPEN STORE"], closeStore:["LADEN SCHLIESSEN","CLOSE STORE"],
    bed:["SCHLAFEN GEHEN","GO TO BED"], bedLocked:["Erst nach Ladenschluss und allen Kunden.","Finish serving customers after closing first."],
    register:["KASSE BENUTZEN","USE REGISTER"], dog:["HUND BEOBACHTEN","CHECK DOG"], light:["LICHT PRÜFEN","CHECK LIGHT"],
    stock:["BESTAND","STOCK"], carry:["Getragen","Carrying"], empty:["Leer","Empty"], none:["Nichts","Nothing"],
    computerTitle:["Bürocomputer","Office computer"], orders:["BESTELLEN","ORDER"], deliveries:["LIEFERUNGEN","DELIVERIES"],
    finances:["FINANZEN","FINANCES"], upgrades:["UPGRADES","UPGRADES"], management:["VERWALTUNG","MANAGEMENT"],
    settingsTab:["EINSTELLUNGEN","SETTINGS"], buyPrice:["Einkauf","Cost"], sellPrice:["Verkauf","Sale"],
    qty:["Menge","Quantity"], total:["Gesamt","Total"], order:["BESTELLEN","ORDER"], ordered:["Lieferung im Lager bereit.","Delivery ready in storage."],
    funds:["Zu wenig Geld.","Insufficient funds."], busy:["Trage zuerst den Karton zum passenden Regal.","Take the box to its shelf first."],
    placed:["Regal aufgefüllt.","Shelf restocked."], wrongShelf:["Dieser Karton gehört zu einem anderen Regal.","This box belongs on another shelf."],
    returnBox:["KARTON ZURÜCKSTELLEN","RETURN BOX"],
    coupon:["Startguthaben für die erste Bestellung","First-order supplier credit"], purchased:["Gekauft","Purchased"],
    needStock:["Fülle zuerst ein Regal auf.","Restock a shelf first."], closing:["Es kommen keine neuen Kunden. Bediene die Wartenden.","No new customers. Serve those waiting."],
    cardNeeded:["Nimm zuerst die Zutrittskarte auf.","Pick up the access card first."],
    id:["AUSWEIS","ID"], list:["VERBOTSLISTE","BANNED LIST"], closeGate:["ZUTRITT SPERREN","DENY ENTRY"],
    customer:["Kunde","Customer"], registerTitle:["Kassenplatz 01","Register 01"], scan:["SCANNEN","SCAN"],
    bag:["EINPACKEN","BAG"], scanner:["SCANNER","SCANNER"], bagArea:["TÜTENBEREICH","BAGGING AREA"],
    dragHint:["Ziehe die Ware über den Scanner und danach in die Tüte. Alternativ die Aktionsknöpfe nutzen.","Drag each item over the scanner, then into the bag. Action buttons also work."],
    receive:["GELD ANNEHMEN","TAKE CASH"], received:["Erhalten","Received"], change:["Rückgeld","Change"],
    given:["Herausgegeben","Returned"], drawer:["GELDSCHUBLADE","CASH DRAWER"], confirmPay:["ZAHLUNG BESTÄTIGEN","CONFIRM PAYMENT"],
    wrongChange:["Zu wenig Rückgeld. Die Zahlung wurde beanstandet.","Too little change. The payment was penalized."],
    fixChange:["Prüfe das Rückgeld und korrigiere den Betrag.","Check and correct the change."],
    overChange:["Zu viel Rückgeld wird vom Konto abgezogen.","Excess change is deducted from your balance."],
    resetChange:["ZURÜCKSETZEN","RESET"], saleDone:["Verkauf abgeschlossen.","Sale completed."],
    caught:["Anomalie abgewehrt.","Anomaly stopped."], falseReject:["Falsche Zutrittssperre.","Incorrect denial."],
    missed:["Anomalie übersehen.","Anomaly missed."], locked:["Gesperrt","Locked"], owned:["GEKAUFT","OWNED"],
    revenue:["Einnahmen","Revenue"], expenses:["Ausgaben","Expenses"], profit:["Tagesgewinn","Daily profit"],
    served:["Bediente Kunden","Customers served"], normal:["Normale Kunden","Normal customers"],
    detected:["Erkannte Anomalien","Anomalies detected"], passed:["Übersehene Anomalien","Anomalies missed"],
    mistakes:["Falsche Entscheidungen","Wrong decisions"], sales:["Verkäufe","Sales"], fines:["Strafen","Fines"],
    balance:["Kontostand","Balance"], goal:["Zielfortschritt","Goal progress"],
    tutorial:["EINWEISUNG","TRAINING"], intro:["Deine Mutter hat dir den alten Laden deiner Eltern überlassen. Ihr spart 500.000 € für ein gemeinsames Zuhause. Bereite den Laden vor und achte darauf, wer ihn betritt.","Your mother left you the old family store. You are saving 500,000 € for a home together. Prepare the store and watch who enters."],
    start:["STARTEN","START"], hint:["AUFGABE","TASK"], done:["Einweisung abgeschlossen.","Training complete."],
    quiet:["Der Hund ruht ruhig.","The dog is resting quietly."], growl:["Der Hund knurrt und hebt den Kopf.","The dog growls and raises its head."],
    steady:["Das Licht bleibt gleichmäßig.","The light stays steady."], flicker:["Die Leuchte wird unregelmäßig dunkler.","The light dims unevenly."],
    ending:["Ein Zuhause für euch","A home for you"], endingText:["Deine Mutter steht vor der offenen Haustür. In ihrer Hand liegt der Schlüssel. „Hier bleiben wir“, sagt sie. Hinter euch fällt warmes Licht auf den Flur.","Your mother stands at the open front door, a key in her hand. ‘We’ll stay here,’ she says. Warm light falls across the hallway behind you."],
    idTitle:["Personalausweis","Identity card"], name:["Name","Name"], born:["Geboren","Born"], number:["Nummer","Number"],
    valid:["Gültig","Valid"], invalid:["Ungültige Prüfziffer","Invalid check digit"], checkDigit:["Prüfziffer","Check digit"],
    banned:["Verbotene Personen","Banned people"], dogTitle:["Hund beobachten","Observe dog"], lightTitle:["Beleuchtung prüfen","Check lighting"],
    status:["Status","Status"], available:["Verfügbar","Available"], noBoxes:["Keine Lieferungen vorhanden.","No deliveries."],
    carried:["Karton aufgenommen.","Box picked up."], access:["Zutrittskarte aufgenommen.","Access card collected."],
    noTarget:["Geh näher an ein Objekt heran.","Move closer to an object."], reportTitle:["TAGESBERICHT – TAG","DAILY REPORT – DAY"],
    buy:["KAUFEN","BUY"], installed:["Upgrade installiert.","Upgrade installed."], shop:["Geschäftsverwaltung","Store management"]
  };
  const TASKS = [
    ["move","Bewege dich mit WASD durch den Raum.","Move around using WASD."],
    ["look","Drehe die Kamera mit der Maus.","Turn the camera with the mouse."],
    ["badge","Gehe zur Kasse und nimm die Zutrittskarte auf.","Go to the register and pick up the access card."],
    ["computer","Gehe zum Bürocomputer und benutze ihn.","Visit and use the office computer."],
    ["order","Bestelle fünf Milchpackungen. Der Lieferant schenkt dir 10 € Startguthaben.","Order five milks. The supplier provides 10 € starter credit."],
    ["box","Hole einen Karton aus dem Lager.","Pick up a box from storage."],
    ["shelf","Bringe den Karton zum passenden Regal.","Take the box to its matching shelf."],
    ["openStore","Öffne den Laden am Eingang.","Open the store at the entrance."],
    ["id","Gehe zur Kasse und prüfe den Ausweis.","Visit the register and inspect the ID."],
    ["list","Vergleiche den Namen mit der Verbotsliste.","Compare the name with the banned list."],
    ["dog","Beobachte den Hund neben der Kasse.","Check the dog beside the register."],
    ["light","Prüfe die Beleuchtung.","Check the lighting."],
    ["scan","Ziehe alle Produkte über den Scanner.","Drag all products over the scanner."],
    ["bag","Packe die gescannten Produkte ein.","Bag the scanned products."],
    ["receive","Nimm das Geld des Kunden entgegen.","Take the customer's cash."],
    ["change","Gib das passende Rückgeld heraus.","Return the correct change."],
    ["pay","Bestätige die Zahlung.","Confirm the payment."],
    ["deny","Prüfe den nächsten Besucher und sperre bei der Anomalie den Zutritt.","Inspect the next visitor and deny the anomaly entry."],
    ["closeStore","Schließe den Laden am Eingang.","Close the store at the entrance."],
    ["bed","Gehe ins Büro und lege dich ins Bett.","Go to the office and use the bed."]
  ];
  function L(key) { const pair=WORDS[key]; return pair ? pair[prefs.lang==="en"?1:0] : key; }
  function T(de,en) { return prefs.lang==="en" ? en : de; }
  const EN_PRODUCTS=["Milk","Bread","Water","Cola","Chips","Apples","Bananas","Pasta","Beans","Chocolate","Coffee","Paper","Cheese","Meat","Frozen food","Delicacies","Bulk pack"];
  const productName=i=>prefs.lang==="en"?EN_PRODUCTS[i]:PRODUCTS[i].name;
  const EN_UPGRADES=["Store tidying","Neon service","New flooring","Wall renovation","Wide scanner","Inspection lamp","Dog training","Product range I","Register refit","New sales floor","Wholesale"];
  const fpMoney=n=>new Intl.NumberFormat(prefs.lang==="en"?"en-IE":"de-DE",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100)+" €";
  const shelfX=[-4.6,-.9,3.1,-2.75];
  const shelfFor=i=>i>=15?3:Math.floor(i/5);
  const uiBtn=(label,action,cls="")=>button(esc(label),"fp:"+action,cls);
  const uiActions=html=>'<div class="actions">'+html+'</div>';
  const row=(a,b)=>'<div class="row"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong></div>';
  function fpFresh() {
    return { phase:"prep", step:0, x:0,z:8.1,yaw:0,pitch:0, stamina:100, badge:false, door:false,
      shelves:Array.from({length:17},(_,i)=>i<15?5:0), boxes:[], carry:null, credit:10,
      tx:null, nextSpawn:0, report:fpReport(), opened:false, innerDoor:false, tutorialMoved:0, tutorialLook:0,
      broom:false,dirt:[],story:{seen:[],treat:false},appearance:{coat:0,skin:0,hair:0,dog:0} };
  }
  function fpStoryData() {
    const f=state.fp;
    f.dirt??=[]; f.story??={seen:[],treat:false}; f.story.seen??=[];
    f.appearance??={coat:0,skin:0,hair:0,dog:0};
    return f;
  }
  function fpMigrate() {
    if (state.fp) return;
    const oldPhase=state.phase;
    const oldReport=state.report;
    const converted=oldReport?{...fpReport(),income:cents(oldReport.income||0),
      fines:cents(oldReport.fines||0),normal:oldReport.normal||0,caught:oldReport.caught||0,
      missed:oldReport.missed||0,false:oldReport.false||0}:fpReport();
    state.fp=fpFresh();
    if (state.tutorial) state.fp.step=-1;
    if (oldPhase==="day" && state.queue.length>state.index) {
      state.queue=state.queue.slice(state.index); state.index=0; state.fp.phase="closed"; state.fp.opened=true;
      state.fp.badge=true; state.fp.step=-1; state.fp.report=converted;
    } else {
      state.queue=[]; state.index=0;
      if (oldPhase==="report") { state.fp.phase="report"; state.fp.report=converted; }
      if (oldPhase==="ending") { state.fp.phase="ending"; state.fp.previousPhase="prep"; }
      if (oldPhase==="upgrade") { state.day++; state.fp.step=-1; }
    }
    state.phase="day";
  }
  function fpReport() { return {income:0,expenses:0,fines:0,normal:0,caught:0,missed:0,false:0}; }
  function fpTask(event) {
    const f=state.fp;
    if (!f || f.step<0 || !TASKS[f.step]) return;
    if (TASKS[f.step][0]===event) {
      f.step++;
      if (f.step>=TASKS.length) { f.step=-1; state.tutorial=true; }
      save(); fpGuide();
    }
  }
  function fpGuide() {
    const f=state.fp, el=$("guide");
    const visible=screen==="game" && f && f.step>=0 && TASKS[f.step];
    el.hidden=!visible;
    if (!visible) return;
    const task=TASKS[f.step];
    el.innerHTML='<span class="eyebrow">'+L("tutorial")+' / '+(f.step+1)+' · '+TASKS.length+'</span><div>'+esc(T(task[1],task[2]))+'</div>'+
      '<small>'+esc(f.step===0?T("W halten, um vorwärtszugehen.","Hold W to move forward."):
        f.step===1?T("Klicke ins Bild und bewege die Maus. Pfeiltasten drehen ebenfalls.","Click the view and move the mouse. Arrow keys also turn."):
        f.step>=12&&f.step<=16?T("Greifen: linke Maustaste halten. Ziehen und loslassen.","Hold left mouse to grab. Drag and release."):
        T("Gehe zum markierten Objekt und drücke E. Klicke ins Bild zum Umsehen.","Walk to the marker and press E. Click the view to look around."))+'</small>'+
      '<div class="meter"><i style="width:'+((f.step+1)/TASKS.length*100)+'%"></i></div>';
  }
  function fpLocalize() {
    document.documentElement.lang=prefs.lang==="en"?"en":"de";
    const set=(id,txt,icon="")=>{ $(id).innerHTML=esc(txt)+(icon?'<b>'+icon+'</b>':""); };
    set("play",L("play"),"↗"); set("continue",L("resumeGame"),"→"); set("settings",L("settings"),"≡"); set("help",T("SPIELHILFE","FIELD GUIDE"),"?");
    document.querySelector(".subtitle").textContent=T("Sechs Wochen. Ein Laden am Waldrand. Ein goldenes Versprechen.","Six weeks. A store at the forest edge. A golden promise.");
    document.querySelector(".tag").innerHTML='<i></i> '+L("archive");
    document.querySelector(".lobby-foot span:last-child").textContent=L("local");
    document.querySelector("#hud .hud-block .eyebrow").textContent=L("branch");
    document.querySelector("#hud .goal .eyebrow").textContent=L("home");
    $("pauseButton").innerHTML='Ⅱ <span>'+L("pause")+'</span>';
    $("pauseButton").setAttribute("aria-label",L("pause"));
    $("controls").textContent=L("controls")+" · "+L("click");
  }
  function fpHud() {
    if (!state.fp) return;
    const f=state.fp;
    $("dayLabel").textContent=L("day")+" "+String(state.day).padStart(2,"0");
    $("shiftLabel").textContent=L(f.phase==="prep"?"prep":f.phase==="open"?"open":"closed")+" · "+Math.round(f.stamina)+"%";
    $("moneyLabel").textContent=fpMoney(Math.round(state.money*100));
    const story=fpStoryData().story;
    document.querySelector("#hud .goal .eyebrow").textContent=T("GOLDENES LECKERLI","GOLDEN TREAT");
    $("goalLabel").textContent=story.treat?T("Versprechen erfüllt","Promise kept"):state.day>42?
      T("Angebot abgelaufen","Offer ended"):T("Angebot bis Tag 42","Offer ends on day 42")+" · "+Math.max(0,43-state.day)+" "+T("Tage","days");
    $("goalFill").style.width=clamp(state.money/150*100,0,100)+"%";
  }
  // Additional rooms use the original polygon primitives and palette.
  function fpBuildRooms() {
    const wall="#66634d", trim="#454938", wood="#706044";
    face([[-7,4.2,-6],[7,4.2,-6],[7,4.2,6],[-7,4.2,6]],"#363a2c");
    face([[7,0,-6],[7,0,6],[7,4.2,6],[7,4.2,-6]],"#55543f");
    for (const [a,b] of [[-7,-1.3],[1.3,7]])
      face([[a,0,6],[b,0,6],[b,4.2,6],[a,4.2,6]],wall);
    face([[-1.3,3.2,6],[1.3,3.2,6],[1.3,4.2,6],[-1.3,4.2,6]],wall);
    for (let x=-7;x<7;x++) for (let z=6;z<12;z++)
      face([[x,0,z],[x+.98,0,z],[x+.98,0,z+.98],[x,0,z+.98]],shade("#5c5941",.75+hash(x*33+z)*.2));
    face([[-7,4.2,6],[7,4.2,6],[7,4.2,12],[-7,4.2,12]],"#36392d");
    face([[-7,0,6],[-7,0,12],[-7,4.2,12],[-7,4.2,6]],"#4c4e3b");
    face([[7,0,6],[7,0,12],[7,4.2,12],[7,4.2,6]],wall);
    face([[-7,0,12],[7,0,12],[7,4.2,12],[-7,4.2,12]],wall);
    box(-5.3,.12,10,1.8,.4,3.1,wood);
    box(-5.3,.52,10,1.65,.20,2.95,"#77765e");
    box(-5.3,.72,9.0,1.35,.15,.65,"#a19a77");
    box(-5.3,.72,10.45,1.65,.08,1.95,"#555e49");
    box(-1.6,.02,10.1,2.7,.78,1.3,wood);
    box(-1.6,.8,10.1,2.9,.12,1.4,"#827252");
    box(-1.6,.93,10.3,1,.75,.48,trim);
    box(-1.6,1.02,10.03,.78,.49,.04,"#87926c");
    box(-1.6,.93,9.64,.88,.045,.34,"#454535");
    for (let row=0;row<3;row++) for (let k=0;k<10;k++)
      box(-1.97+k*.08,.976,9.53+row*.10,.064,.023,.075,"#77745a");
    box(-1.6,.94,9.63,.88,.05,.33,"#66654b");
    box(4.2,.03,10.6,3,.12,1.8,wood);
    for (let i=0;i<5;i++) box(3.1+(i%3)*.86,.15+Math.floor(i/3)*.65,10.6,.78,.62,.85,"#89704a");
    box(0,4.03,9,.5,.1,2,"#b5a471");
    // Refrigerators along the right wall.
    for (const z of [-3.9,-2.3,-.7]) {
      box(6.52,0,z,.82,2.55,1.45,"#525843");
      face([[6.095,.3,z-.61],[6.095,.3,z+.61],[6.095,2.35,z+.61],[6.095,2.35,z-.61]],"#354238");
      line([[6.08,.4,z+.45],[6.08,1.7,z+.45]],"#88846b",2);
    }
    fpExterior();
    if (!state.fp.door) box(-.5,0,-5.98,2.92,3.3,.12,"#3e493b");
    if (!state.fp.innerDoor) box(0,0,6,2.58,3.2,.12,"#514b36");
    if (!state.fp.badge) box(-1.65,1.17,4.0,.22,.025,.14,"#b59d61");
    for (const b of state.fp.boxes) {
      const n=state.fp.boxes.indexOf(b);
      box(3.25+(n%3)*.72,.15+Math.floor(n/3)*.42,8.65,.64,.42,.64,"#92754e");
    }
  }
  const POBST=[
    [-2,3,2.94,4.38],[-6.25,-4.32,8.4,11.6],[-3.05,-.15,9.4,10.8],[2.65,5.75,9.6,11.6],
    [6.05,7,-4.8,.1]
  ];
  const forestTrees=Array.from({length:165},(_,i)=>({x:(hash(i*7+9)*2-1)*32,z:-7-hash(i*13+2)*36,s:.75+hash(i+44)*1.25,seed:i%4}))
    .filter(q=>Math.abs(q.x)>=4.4 && !(q.x>4.3 && q.x<11.2 && q.z<-16 && q.z>-26) &&
      !(q.x<-4 && q.x>-8 && q.z<-14 && q.z>-21));
  function fpTree(x,z,s,seed) {
    box(x,0,z,.20*s,1.15*s,.20*s,"#66503b");
    for (let tier=0;tier<3;tier++) {
      const r=(.85-tier*.16)*s,y=(.65+tier*.57)*s,tip=[x,(2.25+tier*.43)*s,z];
      for (let j=0;j<6;j++) {
        const a=j*Math.PI/3,b=(j+1)*Math.PI/3;
        face([[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],tip],
          shade(["#365e43","#456d4c","#557e54","#3d6548"][(j+seed)%4],.9+tier*.06));
      }
    }
  }
  function fpExterior() { box(0,4.2,0,14.4,.22,12.4,"#414b3c"); box(-.5,3.52,-6.20,7.2,.60,.25,"#4c5440"); box(-.5,3.35,-6.43,3.5,.12,.86,"#746b4c"); for (const x of [-5.25,3.9]) { box(x,1.18,-6.17,2.55,2.03,.22,"#525b43"); face([[x-1.13,1.37,-6.30],[x+1.13,1.37,-6.30],[x+1.13,3.02,-6.30],[x-1.13,3.02,-6.30]],"#8b8055"); box(x,1.38,-6.33,.055,1.65,.06,"#555b42"); box(x,2.15,-6.33,2.25,.055,.06,"#555b42"); } face([[-45,-.18,-6],[45,-.18,-6],[45,-.18,38],[-45,-.18,38]],"#414f3b"); for (let i=0;i<22;i++) { const x=-44+i*4,h=5+hash(i+81)*7; face([[x,-.15,30],[x+4,-.15,30],[x+2,h,33]],shade("#53634e",.82+hash(i)*.22)); } for (let i=0;i<65;i++) { const x=(hash(i*9+45)*2-1)*32,z=14+hash(i*17+72)*13; fpTree(x,z,.85+hash(i+145)*1.1,i%4); } for (let i=0;i<12;i++) { const a=i*Math.PI/6,b=(i+1)*Math.PI/6; face([[-11,12,36],[-11+Math.cos(a)*2.8,12+Math.sin(a)*2.8,36],[-11+Math.cos(b)*2.8,12+Math.sin(b)*2.8,36]],i%3?"#d3b9ab":"#b9a2c2"); } for (let i=0;i<55;i++) { const x=(hash(i*13+1)*2-1)*40,y=7+hash(i*19+5)*15,z=37; face([[x-.04,y,z],[x,y+.10,z],[x+.04,y,z],[x,y-.10,z]],"#c9b9cf"); }
    // Road, verges and a winding forest corridor.
    face([[-38,-.16,-6],[38,-.16,-6],[38,-.16,-45],[-38,-.16,-45]],"#47533b");
    // Exterior canopy and fascia above the supermarket entrance.
    box(0,4.2,0,14.4,.22,12.4,"#414b3c");
    box(-.5,3.52,-6.20,7.2,.60,.25,"#4c5440");
    box(-.5,3.35,-6.43,3.5,.12,.86,"#746b4c");
    face([[-3.4,-.08,-6],[3.4,-.08,-6],[3.4,-.08,-40],[-3.4,-.08,-40]],"#393c38");
    for (let z=-39;z<-7;z+=2.6) {
      face([[-.055,-.065,z],[.055,-.065,z],[.055,-.065,z+1.15],[-.055,-.065,z+1.15]],"#a49b73");
      for (const x of [-3.65,3.65]) box(x,-.10,z,.42,.13,2.55,"#74745a");
    }
    for (const q of forestTrees) fpTree(q.x,q.z,q.s,q.seed);
    // Bus shelter on the western verge.
    for (const x of [-7,-4.9]) for (const z of [-17,-19.5]) box(x,0,z,.11,2.4,.11,"#74745b");
    box(-5.95,2.35,-18.25,2.65,.18,2.9,"#556453");
    box(-5.95,.52,-19.1,1.8,.14,.42,"#927755");
    box(-7,.0,-16.2,.09,2.1,.09,"#8a8061");
    box(-7,1.75,-16.2,.48,.5,.13,"#af9f6b");
    // Neighbouring shop and its illuminated golden-treat sign.
    box(7.5,0,-22,5.1,3.0,6,"#73694d");
    box(7.5,3,-22,5.5,.24,6.4,"#454b39");
    box(7.5,.02,-18.93,1.1,2.12,.12,"#393e31");
    box(7.91,.91,-18.84,.12,.08,.08,"#c6ad72");
    for (const x of [5.65,9.35]) {
      box(x,.8,-18.93,1.05,1.35,.10,"#a28b52");
      box(x,2.17,-18.7,1.45,.12,.65,"#665b42");
    }
    box(7.5,2.35,-18.89,4.4,.53,.14,"#554a30");
    face([[5.4,2.4,-18.79],[9.6,2.4,-18.79],[9.6,2.83,-18.79],[5.4,2.83,-18.79]],
      "#554a30",{text:T("GOLDENES LECKERLI","GOLDEN TREATS"),color:"#e5c373"});
    // A faceted moon and sparse stars beyond the treeline.
    const mx=-8,my=10,mz=-40;
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
      face([[mx,my,mz],[mx+Math.cos(a)*2.5,my+Math.sin(a)*2.5,mz],
        [mx+Math.cos(b)*2.5,my+Math.sin(b)*2.5,mz]],i%3?"#d3b9ab":"#b9a2c2");
    }
    for (let i=0;i<65;i++) {
      const x=(hash(i*11)*2-1)*35,y=5+hash(i*17+2)*13,z=-41;
      face([[x-.035,y,z],[x,y+.09,z],[x+.035,y,z],[x,y-.09,z]],"#bdb3ca");
    }
  }
  function fpObstacles() {
    const list=POBST.slice();
    for (const x of shelfX.slice(0,extraShelf()?4:3)) list.push([x-.55,x+.55,-4.55,-.35]);
    return list;
  }
  function fpBlocked(x,z) {
    const f=state.fp,r=.23;
    if (z< -6.3) {
      if (x< -12 || x>12 || z< -35) return true;
      if (x+r>4.8 && x-r<10.2 && z+r> -25.2 && z-r< -18.9) return true;
      if (x+r> -7.3 && x-r< -4.6 && z+r> -19.8 && z-r< -16.8) return true;
      if (forestTrees.some(q=>Math.hypot(x-q.x,z-q.z)<r+.24*q.s)) return true;
    } else if (x<-6.75 || x>6.75) return true;
    if (z>11.75) return true;
    if (Math.abs(z+6)<r && (!f.door || x<-1.7 || x>.7)) return true;
    if (Math.abs(z-6)<r+.06 && (!f.innerDoor || Math.abs(x)>1.05)) return true;
    return fpObstacles().some(([a,b,c,d])=>x+r>a && x-r<b && z+r>c && z-r<d);
  }
  function fpTargets() {
    const f=state.fp;
    const a=[
      {id:"computer",x:-1.6,z:8.85},{id:"bed",x:-5.3,z:8.1},{id:"box",x:4,z:8.15},
      {id:"openStore",x:-2.8,z:-5.1},{id:"register",x:.5,z:4.95},
      {id:"dog",x:-3,z:4.8},{id:"door",x:0,z:6.8},{id:"doorOutside",x:-.5,z:-5.3}
    ];
    if (!f.badge) a.push({id:"badge",x:-1.65,z:4.75});
    if (!f.broom) a.push({id:"broom",x:-2.7,z:5.25});
    a.push({id:"treatShop",x:7.5,z:-17.8},{id:"busStop",x:-5.95,z:-15.8});
    shelfX.slice(0,extraShelf()?4:3).forEach((x,i)=>a.push({id:"shelf",x:x+.95,z:-2.4,shelf:i}));
    return a;
  }
  function fpNear() {
    const f=state.fp, sin=Math.sin(f.yaw), cos=Math.cos(f.yaw);
    return fpTargets().map(t=>{
      const dx=t.x-f.x,dz=t.z-f.z,dist=Math.hypot(dx,dz);
      return {t,dist,front:dist<.45?1:(dx*sin-dz*cos)/dist};
    }).filter(q=>q.dist<1.85 && q.front>.32).sort((a,b)=>a.dist-b.dist)[0]?.t||null;
  }
  function fpGoal() {
    const f=state.fp;if (!f) return null;
    if (f.step<0) return !f.story?.treat && state.day<=42 && state.money>=150?{id:"treatShop",x:7.5,z:-17.8}:null;
    const id=TASKS[f.step][0], targets=fpTargets();
    const lookup={badge:"badge",computer:"computer",order:"computer",box:"box",shelf:"shelf",openStore:"openStore",
      id:"register",list:"register",dog:"dog",light:"register",scan:"register",bag:"register",
      receive:"register",change:"register",pay:"register",deny:"register",closeStore:"openStore",bed:"bed"};
    if (!lookup[id]) return null;
    return targets.find(t=>t.id===lookup[id] && (id!=="shelf" || !f.carry || t.shelf===shelfFor(f.carry.product)))||null;
  }
  // WebGL draws the same flat-shaded polygons used by the original scene.
  const fpCanvas=$("view3d");
  let gl=null, program=null, mesh=null, dynamicMesh=null, lineMesh=null, dynamicLines=null;
  let fpWorldKey="", fpView=null, fpLast=0, fpWalk=0, fpStride=0, fpFoot=0, fpSaveAt=0, fpHudAt=0, fpDirty=true;
  const colorCache=new Map();
  const walks=new WeakMap();
  const moods=new WeakMap(), departures=[];
  function fpPath(points,speed=2) {
    let duration=0;
    const segments=[];
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],ms=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1])/speed*1000)+(b[2]||0);
      segments.push({a,b,start:duration,ms,wait:b[2]||0}); duration+=ms;
    }
    return {segments,duration};
  }
  function fpPathPosition(path,elapsed) {
    for (const s of path.segments) {
      if (elapsed<=s.start+s.ms) {
        const u=clamp((elapsed-s.start)/Math.max(1,s.ms-s.wait),0,1);
        return [s.a[0]+(s.b[0]-s.a[0])*u,s.a[1]+(s.b[1]-s.a[1])*u];
      }
    }
    const last=path.segments[path.segments.length-1]; return last?[last.b[0],last.b[1]]:[0,0];
  }
  function fpCustomerPosition(c,slot,now) {
    const w=walks.get(c);
    if (!w) return slot===0?[.35,2.15]:[1.65,-.7-slot*1.13];
    if (w.path) return fpPathPosition(w.path,now-w.at);
    const u=clamp((now-w.at)/w.duration,0,1), e=u*u*(3-2*u);
    if (w.entry) {
      if (e<.22) { const v=e/.22; return [-.5+v*2.15,-6.5+v*1.55]; }
      if (slot!==0) { const v=(e-.22)/.78; return [1.65,-4.95+v*(4.95-.7-slot*1.13)]; }
      if (e<.76) return [1.65,-4.95+((e-.22)/.54)*6.45];
      const v=(e-.76)/.24; return [1.65-v*1.3,1.5+v*.65];
    }
    return [w.x+((slot===0 ? .35 : 1.65)-w.x)*e,w.z+((slot===0 ? 2.15 : -.7-slot*1.13)-w.z)*e];
  }
  function fpPerson(x,z,c,slot,now,walk) {
    const moving=!!walk && now-walk.at<walk.duration;
    let yaw=0;
    if (moving) {
      const next=fpCustomerPosition(c,slot,now+60), dx=next[0]-x,dz=next[1]-z;
      yaw=Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):(walk?.browseYaw||0);
    } else yaw=Math.sin(now/1800+c.seed)*.08;
    const start=faces.length;
    const browsing=walk?.shopping && walk.path && walk.path.segments.some(s=>
      s.wait && now-walk.at>=s.start+s.ms-s.wait && now-walk.at<=s.start+s.ms);
    const wait=walk?Math.max(0,now-walk.at-walk.duration):0;
    const impatient=!moving && wait>9000+(c.seed%5)*4500 && c.seed%3===0;
    const f=state.fp, dx=f.x-x, dz=f.z-z;
    const watching=!moving && Math.hypot(dx,dz)<4 && wait>2500+(c.seed%4)*1200 &&
      (c.anomaly ? Math.sin(now/4300+c.seed)>-.6 : c.seed%4===0 && Math.sin(now/2600)>0);
    const look=watching?Math.atan2(dx,dz)-yaw:null;
    person(x,z,c,now/1000,!moving,browsing?"browse":impatient?"impatient":slot===0&&!moving?"pay":"",look===null?null:Math.atan2(Math.sin(look),Math.cos(look)));
    for (let j=start;j<faces.length;j++) faces[j].points=faces[j].points.map(p=>{
      const dx=p[0]-x,dz=p[2]-z;
      return [x+dx*Math.cos(yaw)+dz*Math.sin(yaw),p[1],z-dx*Math.sin(yaw)+dz*Math.cos(yaw)];
    });
    if (moving && walk?.shopping) {
      box(x+.37,.84,z,.30,.23,.27,"#72694b");
    }
    if (!moving && slot===0 && walk) {
      let mood=moods.get(c);
      if (!mood) { mood={next:walk.at+walk.duration+12000+(c.seed%5)*3500}; moods.set(c,mood); }
      if (now>mood.next) {
        fpSound("voice",x,z); mood.next=now+18000+(c.seed%4)*3000;
      }
    }
  }
  function fpDepart(c) {
    const path=fpPath([[.35,2.15],[1.65,1.5],[1.65,-5.15],[-.5,-5.15],[-.5,-6.5]],2.5);
    departures.push({c,at:performance.now(),path});
    if (departures.length>5) departures.shift();
  }
  function fpDepartWorld(now) {
    if (screen!=="game") return;
    for (let i=departures.length-1;i>=0;i--) {
      const d=departures[i], elapsed=now-d.at;
      if (elapsed>=d.path.duration) { departures.splice(i,1); continue; }
      const [x,z]=fpPathPosition(d.path,elapsed), start=faces.length;
      person(x,z,d.c,now/1000,false);
      for (let j=start;j<faces.length;j++) faces[j].points=faces[j].points.map(p=>[2*x-p[0],p[1],2*z-p[2]]);
    }
  }
  function fpColor(s) {
    if (colorCache.has(s)) return colorCache.get(s);
    let c;
    if (s[0]==="#") {
      const n=parseInt(s.slice(1),16); c=[(n>>16)&255,(n>>8)&255,n&255];
    } else c=(s.match(/[\d.]+/g)||["128","128","128"]).slice(0,3).map(Number);
    c=c.map(v=>v/255); colorCache.set(s,c); return c;
  }
  function fpShader(type,src) {
    const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function fpInitGL() {
    try {
      gl=fpCanvas.getContext("webgl",{antialias:true,alpha:true});
      if (!gl) return false;
      const vs=fpShader(gl.VERTEX_SHADER,
        "attribute vec3 p; attribute vec3 c; uniform vec3 eye; uniform vec3 r; uniform vec3 u; uniform vec3 f; uniform float aspect; varying mediump vec3 col; varying mediump float dist; void main(){vec3 v=p-eye; float d=dot(v,f); gl_Position=vec4(dot(v,r)*1.24/aspect,dot(v,u)*1.24,d*1.001-0.10,d); col=c; dist=d;}");
      const fs=fpShader(gl.FRAGMENT_SHADER,
        "precision mediump float; uniform vec3 fogColor; varying mediump vec3 col; varying mediump float dist; void main(){float fog=clamp((dist-4.0)/23.0,0.0,0.82); gl_FragColor=vec4(mix(col,fogColor,fog),1.0);}");
      program=gl.createProgram(); gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.deleteShader(vs); gl.deleteShader(fs);
      mesh=gl.createBuffer(); lineMesh=gl.createBuffer(); dynamicMesh=gl.createBuffer(); dynamicLines=gl.createBuffer();
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(.055,.065,.045,1);
      return true;
    } catch (e) { console.error(e); return false; }
  }
  function fpUpload(list,triBuffer,lnBuffer,usage) {
    const tris=[], lines=[];
    for (const f of list) {
      const c=fpColor(f.color), add=(a,p)=>a.push(p[0],p[1],p[2],c[0],c[1],c[2]);
      if (f.line) {
        for (let i=1;i<f.points.length;i++) { add(lines,f.points[i-1]); add(lines,f.points[i]); }
      } else {
        for (let i=1;i<f.points.length-1;i++) { add(tris,f.points[0]); add(tris,f.points[i]); add(tris,f.points[i+1]); }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,triBuffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(tris),usage);
    gl.bindBuffer(gl.ARRAY_BUFFER,lnBuffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lines),usage);
    return [tris.length/6,lines.length/6];
  }
  let fpCounts=[0,0];
  function fpDrawBuffer(buf,count,mode) {
    if (!count) return;
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    const p=gl.getAttribLocation(program,"p"), c=gl.getAttribLocation(program,"c");
    gl.enableVertexAttribArray(p); gl.enableVertexAttribArray(c);
    gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0); gl.vertexAttribPointer(c,3,gl.FLOAT,false,24,12);
    gl.drawArrays(mode,0,count);
  }
  function fpBasis(x,y,z,yaw,pitch) {
    const f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
    const r=[Math.cos(yaw),0,Math.sin(yaw)], u=cross(r,f);
    return {eye:[x,y,z],f,r,u};
  }
  function fpScreen(p,v) {
    const q=sub(p,v.eye), d=dot(q,v.f), aspect=window.innerWidth/window.innerHeight;
    return {x:window.innerWidth/2*(1+dot(q,v.r)*1.24/(aspect*d)),
      y:window.innerHeight/2*(1-dot(q,v.u)*1.24/d),d};
  }
  function fpDrawWorld(now) {
    requestAnimationFrame(fpDrawWorld);
    if (!gl || !program) return;
    const dt=Math.min(.05,Math.max(0,(now-(fpLast||now))/1000)); fpLast=now;
    if (screen==="game" && !modal && !focusMode && !arriving && !cine && state.fp && state.fp.phase!=="sleep") fpMove(dt,now);
    const dpr=Math.min(1.5,window.devicePixelRatio||1), w=Math.round(innerWidth*dpr), h=Math.round(innerHeight*dpr);
    if (fpCanvas.width!==w || fpCanvas.height!==h) { fpCanvas.width=w; fpCanvas.height=h; }
    const f=state.fp, inWorld=screen==="game" && f;
    const bob=inWorld && !focusMode ? Math.sin(fpWalk*10)*(prefs.calm?.008:.035)*fpStride : 0;
    const lying=inWorld && f.phase==="sleep" ? clamp((now-fpSleepStart)/1700,0,1) : 0;
    const kick=prefs.shake ? Math.max(0,1-(now-fpActionAt)/300)*Math.sin(now*.04)*(prefs.calm ? .003 : .012) : 0;
    fpView=inWorld ? fpBasis(f.x,1.58+bob-lying*.72,f.z,f.yaw+kick,f.pitch) : fpBasis(11.5,4.2,-29.5,Math.atan2(-7.5,-21.5),innerWidth<800?-.27:-.12);
    if (inWorld && focusMode) fpView=fpFocusView(now);
    if (inWorld && cine) fpView=fpCineView(now);
    const key=(f ? [state.upgrades.join(","),f.door,f.innerDoor,f.badge,f.shelves.join(","),JSON.stringify(f.boxes)].join("|") : "lobby");
    if (fpDirty || key!==fpWorldKey) {
      fpWorldKey=key; fpDirty=false; buildStore(); fpCounts=fpUpload(staticFaces,mesh,lineMesh,gl.STATIC_DRAW);
    }
    const outside=!inWorld || (cine ? cine.shot?.out : f.z< -6);
    document.body.classList.toggle("outside-view",Boolean(outside));
    gl.useProgram(program);
    gl.uniform3fv(gl.getUniformLocation(program,"fogColor"),outside?[.22,.19,.31]:[.055,.065,.045]);
    gl.clearColor(...(outside?[.22,.19,.31,0]:[.055,.065,.045,1]));
    gl.viewport(0,0,w,h); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for (const [name,val] of [["eye",fpView.eye],["r",fpView.r],["u",fpView.u],["f",fpView.f]])
      gl.uniform3fv(gl.getUniformLocation(program,name),val);
    gl.uniform1f(gl.getUniformLocation(program,"aspect"),w/h);
    fpDrawBuffer(mesh,fpCounts[0],gl.TRIANGLES); fpDrawBuffer(lineMesh,fpCounts[1],gl.LINES);
    faces=[];
    const c=inWorld && state.queue[state.index];
    if (c) {
      for (let i=0;i<3;i++) {
        const q=state.queue[state.index+i]; if (!q) break;
        const [x,z]=fpCustomerPosition(q,i,now);
        const walk=walks.get(q);
        fpPerson(x,z,q,i,now,walk);
      }
      if (c.mask&8) {
        const tones=["#796139","#846b3d","#917747","#9b8050","#a28a56"];
        const level=prefs.calm || !prefs.vfx ? 2 : clamp(Math.round(2+Math.sin(now/650)*(state.upgrades.includes("lights")?1:2)),0,4);
        face([[-.13,3.83,-3.55],[.13,3.83,-3.55],[.13,3.83,-.65],[-.13,3.83,-.65]],tones[level]);
      }
      fpCounterWorld(c,now);
    }
    fpDepartWorld(now);
    if (inWorld) { fpDirt(); fpStoryActors(now); }
    if (!cine || !cine.shot?.actors) fpDog(now/1000,Boolean(c && (c.mask&4)));
    if (inWorld && prefs.vfx && now<fpEventUntil) {
      const u=1-(fpEventUntil-now)/1600, x=-5+u*10;
      face([[x,1.3,-5.7],[x+.42,1.3,-5.7],[x+.2,2.8,-5.7]],"#242a20");
    }
    const counts=fpUpload(faces,dynamicMesh,dynamicLines,gl.DYNAMIC_DRAW);
    fpDrawBuffer(dynamicMesh,counts[0],gl.TRIANGLES); fpDrawBuffer(dynamicLines,counts[1],gl.LINES);
    fpOverlay(inWorld,now);
  }
  function fpDog(t,alert,baseX=-3,baseZ=4.2,walking=false) {
    const coat=["#78694d","#a77d50","#777c80","#4e453c"][state.fp?.appearance?.dog||0];
    const cycle=t%17, x=baseX+(!alert?Math.sin(clamp((cycle-12)/3,0,1)*Math.PI)*.65:0),z=baseZ;
    const stand=!alert && cycle>12 && cycle<15 ? Math.min(1,(cycle-12)*2,(15-cycle)*2) : 0;
    const y=walking?.13:stand*.24, lift=alert ? .23 : y+.025*Math.sin(t*.8);
    if (walking) for (const dx of [-.24,.24]) for (const dz of [-.13,.13]) {
      const phase=t*9+(dx*dz>0?0:Math.PI), stride=Math.sin(phase)*.10, liftP=Math.max(0,Math.cos(phase))*.045;
      box(x+dx+stride,.04+liftP,z+dz,.10,.20-liftP,.10,coat);
    }
    if (stand>0) for (const dx of [-.23,.23]) for (const dz of [-.12,.12])
      box(x+dx,.06,z+dz,.12,.1+y,.13,"#574d36");
    tapered(x,.12+y,z,.68,.39,.73,.4,.32,coat);
    box(x-.27,.06,z+.17,.22,.13,.23,"#554b35");
    box(x+.25,.06,z+.17,.22,.13,.23,"#554b35");
    box(x-.47,.19,z+Math.sin(t*2)*.08,.29,.12,.13,"#574d36");
    const glance=alert?0:.045*Math.sin(t*.65), yawn=!alert && cycle>8 && cycle<9.5 ? Math.sin((cycle-8)/1.5*Math.PI)*.07 : 0;
    tapered(x+.36,.32+lift,z+glance,.28,.3,.38,.32,.28,coat,.04);
    box(x+.52,.35+lift-yawn,z+.04+glance,.25,.16,.25,coat);
    box(x+.64,.42+lift,z+.04,.07,.08,.17,"#423d2e");
    box(x+.23,.42+lift,z+.13+glance,.12,.2+Math.sin(t*2)*.015,.1,"#584c35");
    if (Math.sin(t*.7)>-.995 || alert) box(x+.47,.52+lift,z+.16+glance,.065,.055,.03,"#28271f");
  }
  // Story shots use separate camera cuts; the player's position is preserved.
  let cine=null, ownerUnlocked=false;
  const shots={
    prologue:[
      {eye:[-2,4.4,-10],end:[.2,3.8,-12],at:[1,1,-21],out:true},
      {eye:[3.7,1.65,-16.7],end:[4.1,1.7,-17.4],at:[7.5,1.6,-19],out:true,actors:[2.5,-16.7]},
      {eye:[1.5,1.25,-14],end:[1.8,1.2,-14.5],at:[2.5,.9,-16.7],out:true,actors:[2.5,-16.7]}
    ],
    opening:[{eye:[-2,1.6,-4.6],end:[-.9,1.6,-4.4],at:[-.5,1.6,-6],out:false},
      {eye:[1,1.7,1],end:[.4,1.6,1.7],at:[-3,1,4.2],out:false}],
    anomaly:[{eye:[1.5,1.5,-.4],end:[1.2,1.5,.2],at:[-.9,1,-2.4],out:false},
      {eye:[-1.6,1.4,5.5],end:[-1.4,1.4,5.1],at:[.35,1.5,2.15],out:false}],
    night:[{eye:[-2.8,1.8,8.2],end:[-3.3,1.7,8.5],at:[-5.3,.8,10],out:false},
      {eye:[-1,2,-7.7],end:[-1,2,-9],at:[-.5,2,-20],out:true}],
    treat:[{eye:[4.2,1.5,-16],end:[4.7,1.6,-17],at:[7.5,1.5,-19],out:true},
      {eye:[2.5,1.4,-16.5],end:[2.8,1.2,-16.8],at:[4,.8,-17.8],out:true,actors:[4,-17.8]}],
    ending:[{eye:[1.4,1.2,-13],end:[2,1.2,-14],at:[3,.9,-16],out:true,actors:[3,-16]},
      {eye:[-2,3,-10],end:[-3,4,-9],at:[2,1,-20],out:true}],
    missed:[{eye:[4,1.8,-16],end:[4.3,1.8,-16.5],at:[7.5,2,-19],out:true},
      {eye:[-2,3,-10],end:[-3,3.8,-9],at:[-3,1,-14],out:true}]
  };
  const sceneNames={
    prologue:T("Der Wunsch","The wish"),opening:T("Ladenöffnung","Opening day"),
    anomaly:T("Die Spur","The trace"),night:T("Nachtruhe","Nightfall"),
    treat:T("Das goldene Angebot","The golden offer"),ending:T("Ein glücklicher Hund","A happy dog"),
    missed:T("Zu spät","Too late")
  };
  const captions={
    prologue:[T("Am Rand des Waldes beginnt eine neue Schicht.","A new shift begins at the edge of the forest."),
      T("Mein Hund wünscht sich ein Goldenes Leckerli. Der Laden nebenan hat es.","My dog wants a Golden Treat. The shop next door has it."),
      T("Das Angebot gilt nur sechs Wochen. Zeit bleibt bis Tag 42.","The offer lasts just six weeks. The deadline is day 42.")],
    opening:[T("Die Türen öffnen sich. Die Nachtschicht beginnt.","The doors open. The night shift begins."),T("Mein Hund bleibt an meiner Seite.","My dog stays by my side.")],
    anomaly:[T("Etwas ist durch den Laden gegangen.","Something passed through the store."),T("Die Spuren lassen sich mit dem Besen entfernen.","The traces can be swept away with the broom.")],
    night:[T("Die Schicht ist vorbei. Morgen geht es weiter.","The shift is over. Tomorrow we continue."),T("Draußen wartet der Wald.","The forest waits outside.")],
    treat:[T("Das Goldene Leckerli gehört jetzt mir.","The Golden Treat is mine."),T("Zeit, es meinem Hund zu geben.","Time to give it to my dog.")],
    ending:[T("Ein Versprechen ist erfüllt.","A promise kept."),T("Ende der Geschichte · Waldstraße 04","Story complete · Forest Road 04")],
    missed:[T("Sechs Wochen sind vergangen. Das Angebot ist vorbei.","Six weeks have passed. The offer has ended."),
      T("Mein Hund und ich finden einen neuen Weg.","My dog and I will find another way.")]
  };
  function fpCine(name,done=null,force=false) {
    if (!shots[name]) return;
    const f=fpStoryData();
    if (!force && f.story.seen.includes(name)) { if(done) done(); return; }
    if (cine) fpCineEnd();
    fpRelease(); closeModal(); fpPanel=""; focusMode=""; held=null;
    cine={name,at:performance.now(),shot:null,idx:-1,done,force};
    $("cinema").hidden=false; document.body.classList.add("cinematic");
    $("skipScene").textContent=T("Überspringen · Esc","Skip · Esc");
    if (!force) { f.story.seen.push(name); save(); }
    fpSound("creak",f.x,f.z);
  }
  function fpCineEnd() {
    if (!cine) return;
    const done=cine.done; cine=null; $("cinema").hidden=true;
    document.body.classList.remove("cinematic"); if (done) done();
    else { fpHud(); fpGuide(); }
  }
  function fpCineView(now) {
    const list=shots[cine.name],elapsed=now-cine.at,ms=2900;
    const i=Math.min(list.length-1,Math.floor(elapsed/ms)),s=list[i];
    if (i!==cine.idx) {
      cine.idx=i; cine.shot=s; $("sceneCaption").textContent=captions[cine.name][i]||sceneNames[cine.name];
    }
    const u=clamp((elapsed-i*ms)/ms,0,1),v=u*u*(3-2*u);
    const eye=s.eye.map((n,j)=>n+(s.end[j]-n)*v),d=sub(s.at,eye);
    if (elapsed>=list.length*ms) queueMicrotask(()=>{if(cine && now-cine.at>=shots[cine.name].length*ms) fpCineEnd();});
    return fpBasis(...eye,Math.atan2(d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2])));
  }
  const playerCoats=["#59684d","#526c78","#846345","#765c69"],playerSkins=["#ae9277","#8d715c","#b99c80","#79604f"],playerHair=["#30291f","#514638","#777263","#8c6441"];
  function fpStoryActors(now) {
    if (!cine?.shot?.actors) return;
    const [baseX,z]=cine.shot.actors,a=fpStoryData().appearance;
    const progress=clamp((now-cine.at-cine.idx*2900)/2900,0,1),x=baseX-.32+progress*.64;
    const start=faces.length;
    person(x,z,{seed:12,skin:playerSkins[a.skin]||playerSkins[0],hair:playerHair[a.hair]||playerHair[0],
      coat:playerCoats[a.coat]||playerCoats[0]},now/1000,false);
    for (let j=start;j<faces.length;j++) faces[j].points=faces[j].points.map(p=>[x+p[2]-z,p[1],z-p[0]+x]);
    fpDog(now/1000,false,x+.75,z+.12,true);
  }
  function fpDirt() {
    const f=fpStoryData();
    for (const q of f.dirt) {
      for (let i=0;i<7;i++) {
        const a=i*Math.PI*2/7,x=q.x+Math.cos(a)*.22,z=q.z+Math.sin(a)*.22;
        face([[x-.16,.022,z],[x,.022,z-.16],[x+.20,.022,z-.03],[x+.08,.022,z+.18]],i%2?"#343329":"#45402d");
      }
    }
    if (!f.broom) {
      box(-2.7,.11,5.25,.48,.16,.22,"#8d714b");
      box(-2.7,.26,5.25,.045,1.45,.045,"#9f8052");
    }
  }
  // Physical movement, inventory and shift lifecycle.
  let focusMode="", focusAt=0, focusFrom=null, held=null, pointerPos=null, terminalText="", terminalLog=[], terminalScroll=0, fpScannerAt=-10000, changeKey="";
  let arriving=false, arrivalAt=0, arrivalKind="";
  const keys=new Set();
  let locked=false, fpReturn="lobby", fpPanel="", fpSleepStart=0, fpActionAt=-10000, fpEventAt=0, fpEventUntil=0;
  const denominations=[5000,2000,1000,500,200,100,50,20,10,5,2,1];
  const cents=n=>Math.round(n*100);
  const price=i=>Math.round(PRODUCTS[i].price*100*multiplier());
  const cost=i=>Math.max(1,Math.round(PRODUCTS[i].price*45));
  function fpFocus(mode) {
    focusFrom=fpView; focusMode=mode; focusAt=performance.now(); held=null; pointerPos=null;
    fpRelease(); document.body.classList.add("physical"); $("crosshair").hidden=true;
    $("interactHint").hidden=true; $("waypoint").hidden=true; $("physicalHud").hidden=false;
    if (mode==="register") fpPanel="register";
  }
  function fpUnfocus() {
    const keepModal=fpPanel==="ending";
    focusMode=""; held=null; pointerPos=null;
    $("changePanel").hidden=true; changeKey="";
    if (!keepModal) { fpPanel=""; closeModal(); }
    keys.clear();
    document.body.classList.remove("physical"); $("physicalHud").hidden=true;
    $("crosshair").hidden=keepModal; $("terminalInput").blur(); fpGuide(); fpHud(); save();
  }
  function fpFocusView(now) {
    const target=focusMode==="register"?fpBasis(.45,2.25,5.85,0,-.58):fpBasis(-1.6,1.52,9.28,Math.PI,-.10);
    if (!focusFrom) return target;
    const t=clamp((now-focusAt)/300,0,1), u=t*t*(3-2*t);
    if (t===1) { focusFrom=null; return target; }
    const yaw0=Math.atan2(focusFrom.f[0],-focusFrom.f[2]), yaw1=Math.atan2(target.f[0],-target.f[2]);
    const delta=Math.atan2(Math.sin(yaw1-yaw0),Math.cos(yaw1-yaw0));
    const pitch0=Math.asin(clamp(focusFrom.f[1],-1,1)), pitch1=Math.asin(clamp(target.f[1],-1,1));
    const eye=focusFrom.eye.map((v,i)=>v+(target.eye[i]-v)*u);
    return fpBasis(...eye,yaw0+delta*u,pitch0+(pitch1-pitch0)*u);
  }
  function fpPhysicalInit(tx,c) {
    if (!Array.isArray(tx.positions)) tx.positions=c.items.map((p,i)=>({
      x:tx.scanned.includes(i)?-.1+Math.floor(i/3)*.27:-1.55+Math.floor(i/3)*.32,
      z:3.3+(i%3)*.30
    }));
    if (typeof tx.drawer!=="boolean") tx.drawer=false;
  }
  function fpCashPaid(c) {
    const total=c.items.reduce((s,p)=>s+price(p),0);
    return Math.ceil(total/500)*500+(total%500===0?500:0);
  }
  const cashSpots=()=>denominations.map((value,i)=>({value,x:.72+(i%6)*.23,z:4.48+Math.floor(i/6)*.28}));
  const counterControls={
    drawer:{x:1.28,y:.70,z:4.34}, deny:{x:2.72,y:1.16,z:3.24},
    reset:{x:2.72,y:1.13,z:3.64}, pay:{x:2.72,y:1.13,z:4.02},
    till:{x:2.24,y:1.15,z:4.10}, change:{x:.40,y:1.19,z:3.08},
    bag:{x:1.28,y:1.43,z:3.67}
  };
  let drawerMotion=null;
  function fpCounterWorld(c,now) {
    const tx=state.fp.tx;
    if (tx) fpPhysicalInit(tx,c);
    const pos=tx?.positions||c.items.map((p,i)=>({x:-1.55+Math.floor(i/3)*.32,z:3.3+(i%3)*.30}));
    face([[-.85,1.076,3.12],[-.35,1.076,3.12],[-.35,1.076,4.16],[-.85,1.076,4.16]],
      now-fpScannerAt<220?"#a15e43":"#485847");
    box(1.28,1.07,3.67,.66,.30,.70,"#987c52");
    box(1.28,1.372,3.67,.52,.008,.53,"#443e2c");
    box(1.28,.65,4.34,.45,.08,.10,"#8a8060");
    box(2.72,1.05,3.24,.23,.09,.22,"#8c6247");
    box(2.72,1.05,3.64,.23,.07,.22,"#766e4d");
    box(2.72,1.05,4.02,.23,.07,.22,"#78805a");
    const walk=walks.get(c), placed=walk?clamp((now-walk.at-walk.duration)/800,0,1):1;
    c.items.forEach((p,i)=>{
      if (placed<(i+1)/c.items.length || tx?.bagged.includes(i)) return;
      const q=pos[i], lift=held?.kind==="product" && held.i===i ? .07 : 0;
      box(q.x,1.08+lift,q.z,.23,.22,.21,PRODUCTS[p].color);
    });
    if (placed>0 && placed<1) {
      const p=pos[Math.min(c.items.length-1,Math.floor(placed*c.items.length))];
      box(p.x,1.30,p.z-.18*(1-placed),.15,.12,.19,"#a58a70");
    }
    if (!tx) return;
    if (tx.bagged.length===c.items.length && !tx.received)
      box(held?.kind==="cash"?held.x:.4,1.15,held?.kind==="cash"?held.z:3.08,.40,.018,.20,"#82906a");
    if (tx.received) box(2.24,1.10,4.10,.40,.025,.20,"#82906a");
    const m=drawerMotion, t=m?clamp((now-m.at)/260,0,1):1;
    const slide=m?m.from+(m.to-m.from)*(t*t*(3-2*t)):(tx.drawer?1:0);
    if (slide>0) {
      const dz=(1-slide)*.63;
      box(1.28,.53,4.66-dz,1.48,.10,.65,"#57533e");
      box(1.28,.62,4.97-dz,1.48,.14,.08,"#71674b");
      for (const q of cashSpots()) {
        const drag=held?.kind==="coin" && held.value===q.value;
        box(drag?held.x:q.x,.65+(drag?.18:0),drag?held.z:q.z-dz,.17,.045,.18,q.value>=500?"#82906a":"#a69561");
      }
    }
    for (let i=0;i<Math.min(8,tx.returned?Math.ceil(tx.returned/500):0);i++)
      box(.27+(i%4)*.09,1.09+Math.floor(i/4)*.025,3.09,.075,.025,.10,"#a69561");
    if (held?.kind==="coin") box(held.x,1.37,held.z,.17,.045,.18,"#b09c68");
  }
  function fpRayPlane(x,y,height=1.19) {
    if (!fpView) return null;
    const nx=(2*x/innerWidth-1)*(innerWidth/innerHeight)/1.24, ny=(1-2*y/innerHeight)/1.24;
    const d=fpView.f.map((v,i)=>v+fpView.r[i]*nx+fpView.u[i]*ny);
    if (Math.abs(d[1])<.001) return null;
    const t=(height-fpView.eye[1])/d[1]; if (t<=0) return null;
    return {x:clamp(fpView.eye[0]+d[0]*t,-1.85,2.85),z:clamp(fpView.eye[2]+d[2]*t,3.12,4.16)};
  }
  function fpHit(x,y,p,rx=.12,ry=.12,rz=.12,pad=7) {
    let xs=[],ys=[];
    for (const dx of [-rx,rx]) for (const dy of [-ry,ry]) for (const dz of [-rz,rz]) {
      const s=fpScreen([p.x+dx,p.y+dy,p.z+dz],fpView);
      if (s.d>0) { xs.push(s.x); ys.push(s.y); }
    }
    return xs.length && x>=Math.min(...xs)-pad && x<=Math.max(...xs)+pad && y>=Math.min(...ys)-pad && y<=Math.max(...ys)+pad;
  }
  function fpNearest(x,y,points,rx,ry,rz,pad) {
    let best=null, dist=Infinity;
    for (const entry of points) {
      const p=entry.p;
      if (!fpHit(x,y,p,rx,ry,rz,pad)) continue;
      const q=fpScreen([p.x,p.y,p.z],fpView), d=(q.x-x)**2+(q.y-y)**2;
      if (d<dist) { best=entry; dist=d; }
    }
    return best;
  }
  function fpPhysicalDown(e) {
    if (focusMode!=="register" || modal || !fpView || e.button!==0) return;
    if (performance.now()-focusAt<300) return;
    const tx=state.fp.tx,c=state.queue[state.index]; if (!tx||!c) return;
    const x=e.clientX,y=e.clientY;
    if (state.fp.step>=0 && ![12,13,14,15,16,17].includes(state.fp.step)) return;
    const products=c.items.map((_,i)=>({i,p:{...tx.positions[i],y:1.19}}))
      .filter(o=>!tx.bagged.includes(o.i) && (state.fp.step<0 || [12,13].includes(state.fp.step)));
    const product=fpNearest(x,y,products,.12,.11,.11,4);
    if (product) {
      const {i,p}=product;
      held={kind:"product",i,x:p.x,z:p.z,id:e.pointerId,scanned:tx.scanned.includes(i)};
      fpSound("pick"); fpCanvas.setPointerCapture?.(e.pointerId); e.preventDefault(); return;
    }
    const all=tx.bagged.length===c.items.length;
    if (all && !tx.received && (state.fp.step<0 || state.fp.step===14) && fpHit(x,y,counterControls.change,.22,.12,.12,8)) {
      held={kind:"cash",x:.4,z:3.08,id:e.pointerId}; fpSound("pick");
      fpCanvas.setPointerCapture?.(e.pointerId); e.preventDefault(); return;
    }
    if (tx.drawer) {
      const coin=fpNearest(x,y,cashSpots().map(q=>({value:q.value,p:{x:q.x,y:.72,z:q.z}})),.09,.04,.09,3);
      if (coin) {
        held={kind:"coin",value:coin.value,x:coin.p.x,z:coin.p.z,id:e.pointerId}; fpSound("coin");
        fpCanvas.setPointerCapture?.(e.pointerId); e.preventDefault(); return;
      }
    }
    const handle=tx.drawer?{x:1.28,y:.70,z:4.97}:counterControls.drawer;
    if (tx.received && fpHit(x,y,handle,.26,.09,.10,6)) {
      const from=tx.drawer?1:0; tx.drawer=!tx.drawer; drawerMotion={at:performance.now(),from,to:tx.drawer?1:0};
      if (tx.drawer) tx.drawerUsed=true; fpSound("drawer"); save(); return;
    }
    if (!tx.scanned.length && fpHit(x,y,counterControls.deny,.13,.08,.13,7)) {
      fpFinishCustomer(true); if (state.queue[state.index]!==c) fpUnfocus(); return;
    }
    if (tx.received && tx.drawer && fpHit(x,y,counterControls.reset,.13,.08,.13,7)) {
      tx.returned=0; fpSound("drawer"); save(); return;
    }
    if (tx.received && tx.drawerUsed && !tx.drawer && fpHit(x,y,counterControls.pay,.13,.08,.13,7)) {
      fpFinishCustomer(false); if (state.queue[state.index]!==c) fpUnfocus();
    }
  }
  function fpPhysicalMove(e) {
    if (focusMode!=="register") return;
    pointerPos={x:e.clientX,y:e.clientY};
    if (!held || held.id!==e.pointerId) return;
    const p=fpRayPlane(e.clientX,e.clientY); if (!p) return;
    const tx=state.fp.tx; if (!tx) return;
    if (held.kind==="product") {
      const old=tx.positions[held.i]; let hit=false;
      const wide=state.upgrades.includes("scanner"), left=wide?-1.02:-.85, right=wide?-.20:-.35;
      for (let j=0;j<=12;j++) {
        const u=j/12, xx=old.x+(p.x-old.x)*u, zz=old.z+(p.z-old.z)*u;
        if (xx>=left && xx<=right && zz>=3.12 && zz<=4.16) hit=true;
      }
      if (hit && !tx.scanned.includes(held.i) && (state.fp.step<0 || state.fp.step===12)) {
        tx.scanned.push(held.i); fpSound("scan"); fpScannerAt=performance.now();
        const c=state.queue[state.index]; if (tx.scanned.length===c.items.length) fpTask("scan");
      }
      old.x=p.x; old.z=p.z; held.x=p.x; held.z=p.z;
    } else { held.x=p.x; held.z=p.z; }
    e.preventDefault();
  }
  function fpPhysicalUp(e,cancel=false) {
    if (!held || held.id!==e.pointerId) return;
    if (!cancel) fpPhysicalMove(e);
    const h=held, tx=state.fp.tx, c=state.queue[state.index]; held=null;
    if (!tx||!c) return;
    if (!cancel) {
      const near=(p,dx,dz)=>Math.abs(h.x-p.x)<dx && Math.abs(h.z-p.z)<dz;
      if (h.kind==="product" && tx.scanned.includes(h.i) && (state.fp.step<0 || state.fp.step===13) && near(counterControls.bag,.42,.45)) {
        tx.bagged.push(h.i); fpSound("paper");
        if (tx.bagged.length===c.items.length) fpTask("bag");
      } else if (h.kind==="cash" && near(counterControls.till,.48,.30)) {
        tx.received=true; fpTask("receive"); fpSound("cash");
      } else if (h.kind==="coin" && near(counterControls.change,.48,.30)) {
        tx.returned+=h.value; fpSound("coin");
        if (tx.returned===fpCashPaid(c)-c.items.reduce((s,p)=>s+price(p),0)) fpTask("change");
      }
      if (h.kind==="product" && tx.scanned.includes(h.i) && !tx.bagged.includes(h.i) &&
          state.fp.step===12 && near(counterControls.bag,.42,.45)) {
        tx.positions[h.i]={x:-.10+Math.floor(h.i/3)*.25,z:3.3+(h.i%3)*.30};
      }
    }
    save();
  }
  function fpNew() {
    state=fresh(); state.phase="day"; state.fp=fpFresh(); state.queue=[]; state.index=0;
    fpCustomize(true);
  }
  function fpEnter(skipArrival=false) {
    fpMigrate(); screen="game"; closeModal(); fpPanel=""; keys.clear();
    $("lobby").hidden=true; $("hud").hidden=false; $("console").hidden=true;
    document.body.classList.add("in-world"); $("crosshair").hidden=false;
    fpHud(); fpGuide(); fpDirty=true; fpLast=0;
    state.fp.nextSpawn=performance.now()+1500;
    if (state.fp.phase==="report") fpReportDialog();
    else if (state.fp.phase==="ending") fpEnding();
    else if (state.fp.phase==="sleep") { state.fp.phase="report"; save(); fpReportDialog(); }
    else if (!skipArrival) fpArrival(state.fp.step===0?"first":"resume");
  }
  function fpCustomize(first=false) {
    const a=fpStoryData().appearance;
    const choices={
      coat:[T("Moos","Moss"),T("Nebelblau","Mist blue"),T("Bernstein","Amber"),T("Malve","Mauve")],
      skin:[T("Hell","Light"),T("Warm","Warm"),T("Sand","Sand"),T("Dunkel","Dark")],
      hair:[T("Dunkel","Dark"),T("Kastanie","Chestnut"),T("Silber","Silver"),T("Kupfer","Copper")],
      dog:[T("Waldhund","Forest dog"),T("Goldbraun","Golden brown"),T("Silber","Silver"),T("Dunkel","Dark")]
    };
    const labels={coat:T("Jacke","Jacket"),skin:T("Haut","Skin"),hair:T("Haare","Hair"),dog:T("Fell des Hundes","Dog coat")};
    fpOpen(T("Charakter & Hund","Character & dog"),T("Vorbereitung","Preparation"),
      '<div class="character-preview" id="customPreview"></div><div class="owner-fields">'+
      Object.entries(choices).map(([k,arr])=>'<label>'+esc(labels[k])+'<select data-look="'+k+'">'+
        arr.map((v,i)=>'<option value="'+i+'" '+(a[k]===i?"selected":"")+'>'+esc(v)+'</option>').join("")+'</select></label>').join("")+
      '</div>'+uiActions(uiBtn(T("Zufällig","Randomize"),"randomLook")+uiBtn(first?T("Geschichte starten","Start story"):L("back"),first?"startStory":"pause","primary")),
      first?"customFirst":"custom");
    fpPreview();
  }
  function fpPreview() {
    const a=fpStoryData().appearance,el=$("customPreview"); if (!el) return;
    const svg=(body)=>'<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
    const poly=(p,c)=>'<polygon points="'+p+'" fill="'+c+'"/>';
    el.innerHTML=svg(poly("25,105 29,72 41,61 59,61 72,72 78,105",playerCoats[a.coat]||playerCoats[0])+
      poly("30,30 43,19 62,24 72,42 62,61 42,66 29,49",playerSkins[a.skin]||playerSkins[0])+
      poly("27,38 30,22 49,13 67,22 73,36 54,27 39,34",playerHair[a.hair]||playerHair[0])+
      poly("38,42 45,42 45,45 38,45","#332b23")+poly("56,42 63,42 63,45 56,45","#332b23"))+
      svg(poly("12,83 20,59 57,55 75,69 78,91 20,96",["#78694d","#a77d50","#777c80","#4e453c"][a.dog])+
      poly("53,61 66,42 85,51 91,69 73,78",["#887654","#b8905d","#92989a","#67584a"][a.dog])+
      poly("63,48 66,35 75,49","#584737")+poly("84,56 93,60 91,67 83,64","#33291f")+
      poly("75,53 80,53 80,57 75,57","#33291f")+poly("19,89 30,89 30,101 17,101","#67513b")+
      poly("58,86 70,86 74,100 59,100","#67513b"));
  }
  function fpArrival(kind) {
    if (arriving) return;
    const f=state.fp, curtain=$("arrivalCurtain"), start=performance.now();
    arriving=true; arrivalKind=kind; arrivalAt=start; curtain.hidden=false; curtain.style.opacity="1";
    fpRelease();
    if (kind==="first") { f.x=-.5; f.z=-8.6; f.yaw=Math.PI; f.pitch=0; f.door=false; }
    if (kind==="wake") { f.x=-5.3; f.z=10.1; f.yaw=0; f.pitch=.5; }
    const duration=kind==="first"?3000:kind==="wake"?1900:900;
    const tick=now=>{
      const u=clamp((now-start)/duration,0,1), v=u*u*(3-2*u);
      curtain.style.opacity=String(1-clamp((u-.12)/.5,0,1));
      if (kind==="first") {
        f.door=u>.22;
        if (u>.22 && u<.24) fpSound("door",-.5,-6);
        const enter=clamp(v/.72,0,1), aisle=clamp((v-.72)/.28,0,1);
        f.x=-.5+aisle*2.15; f.z=-8.6+enter*3.45+aisle*.2;
        f.yaw=Math.PI; f.pitch=-.04+Math.sin(v*Math.PI*4)*.009;
      } else if (kind==="wake") {
        f.x=-5.3+clamp((v-.5)*2,0,1)*5.3; f.z=10.1-clamp(v*2,0,1)*2; f.yaw=0; f.pitch=.5*(1-v);
      }
      if (u<1) requestAnimationFrame(tick);
      else {
        if (kind==="first") f.door=false;
        if (kind==="wake") { f.x=0; f.z=8.1; f.pitch=0; }
        curtain.hidden=true; curtain.style.opacity="0"; arriving=false; arrivalKind=""; save();
      }
    };
    requestAnimationFrame(tick);
  }
  function fpRelease() {
    if (document.pointerLockElement===fpCanvas && document.exitPointerLock) document.exitPointerLock();
    keys.clear();
  }
  function fpOpen(title,subTitle,html,panel) {
    fpRelease(); fpPanel=panel; showModal(title,subTitle,html);
    const f=state.fp;
    if (screen==="game" && f && f.step>=0 && TASKS[f.step]) {
      const task=TASKS[f.step], note=document.createElement("div");
      note.className="hint"; note.textContent=L("tutorial")+" · "+T(task[1],task[2]);
      $("dialog").insertBefore(note,$("dialog").children[2]||null);
    }
    $("crosshair").hidden=true; $("interactHint").hidden=true; $("waypoint").hidden=true;
  }
  function fpClose() {
    closeModal(); fpPanel=""; keys.clear();
    if (screen==="game") { $("crosshair").hidden=false; fpGuide(); fpHud(); }
  }
  function fpSound(kind,x=state.fp.x,z=state.fp.z) {
    if (!audio || !buses || audio.state!=="running") return;
    const table={step:[85,.10,.045,48],run:[105,.09,.055,55],door:[160,.45,.07,75],
      pick:[420,.15,.06,310],drop:[170,.18,.06,90],computer:[740,.12,.06,580],
      coin:[1120,.13,.06,760],cash:[550,.22,.07,810],scan:[1050,.11,.10,1050],sleep:[110,1.4,.045,55],
      creak:[140,.8,.045,65],growl:[76,.9,.13,43],bag:[280,.18,.05,160],
      drawer:[190,.22,.06,80],type:[440,.055,.025,320],voice:[145,.52,.035,112],
      paper:[410,.19,.04,180],electric:[180,.28,.035,65]};
    const a=table[kind]; if (!a) return;
    const f=state.fp, dx=x-f.x,dz=z-f.z;
    const pan=clamp((dx*Math.cos(f.yaw)+dz*Math.sin(f.yaw))/Math.max(1,Math.hypot(dx,dz)),-1,1);
    const t=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain();
    const floor=state.fp.z>6?"wood":state.fp.z<-6?"road":"tile";
    if (kind==="step" || kind==="run") {
      a[0]=floor==="wood"?125:floor==="road"?72:95;
      a[3]=floor==="wood"?65:45;
    }
    osc.type=kind==="growl"||kind==="electric"?"sawtooth":kind==="step"||kind==="run"||kind==="creak"?"triangle":"sine";
    osc.frequency.setValueAtTime(a[0],t); osc.frequency.exponentialRampToValueAtTime(a[3],t+a[1]);
    const strength=kind==="growl" && state.upgrades.includes("dog") ? 1.4 : 1;
    gain.gain.setValueAtTime(.0001,t); gain.gain.exponentialRampToValueAtTime(a[2]*strength/Math.max(1,Math.hypot(dx,dz)*.45),t+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,t+a[1]);
    if (kind==="voice") {
      const filter=audio.createBiquadFilter(); filter.type="bandpass"; filter.frequency.value=680; filter.Q.value=1.5;
      osc.type="sawtooth"; osc.connect(filter); filter.connect(gain);
    } else osc.connect(gain);
    if (audio.createStereoPanner) { const p=audio.createStereoPanner(); p.pan.value=pan; gain.connect(p); p.connect(buses.effects); }
    else gain.connect(buses.effects);
    osc.start(t); osc.stop(t+a[1]+.01);
  }
  function fpMove(dt,now) {
    const f=state.fp;
    const turn=(keys.has("ArrowRight")?1:0)-(keys.has("ArrowLeft")?1:0);
    if (turn) { f.yaw+=turn*dt*1.6; fpTask("look"); }
    const forward=(keys.has("KeyW")?1:0)-(keys.has("KeyS")?1:0);
    const side=(keys.has("KeyD")?1:0)-(keys.has("KeyA")?1:0);
    const mag=Math.hypot(forward,side);
    fpStride+=((mag?1:0)-fpStride)*Math.min(1,dt*9);
    const running=mag>0 && (keys.has("ShiftLeft")||keys.has("ShiftRight")) && f.stamina>1;
    f.stamina=clamp(f.stamina+(running?-24:15)*dt,0,100);
    if (mag) {
      const speed=(running?3.5:2.05)*dt/mag;
      const dx=(Math.sin(f.yaw)*forward+Math.cos(f.yaw)*side)*speed;
      const dz=(-Math.cos(f.yaw)*forward+Math.sin(f.yaw)*side)*speed;
      const ox=f.x, oz=f.z;
      if (!fpBlocked(f.x+dx,f.z)) f.x+=dx;
      if (!fpBlocked(f.x,f.z+dz)) f.z+=dz;
      const moved=Math.hypot(f.x-ox,f.z-oz);
      if (moved) fpWalk+=dt*(running?1.5:1);
      if (f.step===0) { f.tutorialMoved+=moved; if (f.tutorialMoved>.55) fpTask("move"); }
      if (moved && now-fpFoot>(running?300:440)) { fpSound(running?"run":"step"); fpFoot=now; }
    }
    if (now-fpSaveAt>2500) { fpSaveAt=now; save(); }
    if (now-fpHudAt>250) { fpHudAt=now; fpHud(); }
    if (f.phase==="open" && now>=f.nextSpawn) fpSpawn(now);
    if (f.phase==="closed" && state.index>=state.queue.length && !f.tx) f.phase="bedReady";
    if (f.phase==="open" && !fpEventAt) fpEventAt=now+25000;
    if (f.phase==="open" && now>fpEventAt) {
      fpSound("creak",rand(-6,6),rand(-5,5)); fpEventUntil=now+1600; fpEventAt=now+rand(25000,45000);
    }
  }
  function fpSpawn(now,forced=null) {
    const f=state.fp;
    if (f.phase!=="open" || state.queue.length-state.index>=3) return;
    if (f.step>=0 && (state.queue.length>state.index || f.step>=18)) return;
    const available=f.shelves.slice();
    for (let n=state.index;n<state.queue.length;n++) for (const i of state.queue[n].items) available[i]--;
    const items=[];
    for (let k=0, count=rand(2,4);k<count;k++) {
      const choices=available.map((v,i)=>v>0?i:-1).filter(i=>i>=0);
      if (!choices.length) break;
      const i=pick(choices); items.push(i); available[i]--;
    }
    if (!items.length) { f.phase="closed"; save(); toast(L("needStock")); return; }
    const training=f.step>=0;
    const anomaly=forced!==null?forced:training?f.step===17:Math.random()<Math.min(.52,.12+state.day*.018);
    const c=makeCustomer(anomaly,anomaly&&training?15:undefined); c.items=items;
    if (anomaly) {
      const spots=[{x:1.55,z:-.05},{x:-2.7,z:-3.2},{x:4.7,z:-1.3}],q=spots[c.seed%spots.length];
      const f=fpStoryData(); if (!f.dirt.some(d=>d.x===q.x&&d.z===q.z)) f.dirt.push(q);
    }
    const slot=state.queue.length-state.index;
    state.queue.push(c);
    if (training) walks.set(c,{at:now,duration:slot===0?2800:2000,entry:true,x:-.5,z:-6.5});
    else {
      const shelf=shelfX[shelfFor(c.items[0])]+.95, pause=1200+(c.seed%5)*550;
      const end=slot===0?[[1.65,1.5],[.35,2.15]]:[[1.65,-.7-slot*1.13]];
      const path=fpPath([[-.5,-6.5],[-.5,-5.15],[shelf,-5.15],[shelf,-2.4,pause],
        [shelf,-5.15],[1.65,-5.15],...end],1.7+(c.seed%3)*.18);
      walks.set(c,{at:now,duration:path.duration,path,shopping:true,browseYaw:-Math.PI/2});
    }
    f.nextSpawn=now+rand(6500,9500); save();
    if (c.mask&4) fpSound("growl",-3,4.2);
  }
  function fpInteract() {
    if (screen!=="game" || modal) return;
    fpActionAt=performance.now();
    const f=state.fp,t=fpNear();
    if (!t) { toast(L("noTarget")); return; }
    if (t.id==="broom") { f.broom=true; save(); fpSound("pick"); toast(T("Besen aufgenommen. Auf Schmutz klicken, um zu fegen.","Broom picked up. Click dirt to sweep.")); return; }
    if (t.id==="busStop") { fpCine("prologue",null,true); return; }
    if (t.id==="treatShop") {
      if (f.story.treat) { toast(T("Das Leckerli ist schon gekauft.","You already bought the treat.")); return; }
      if (state.day>42) { toast(T("Das Angebot ist abgelaufen.","The offer has ended.")); return; }
      fpOpen(T("Goldenes Leckerli","Golden Treat"),T("Laden nebenan","Neighbour shop"),
        '<p>'+esc(T("Ein goldenes Leckerli für 150 €. Möchtest du es kaufen?","A Golden Treat costs €150. Buy it?"))+'</p>'+
        uiActions(uiBtn(T("Kaufen · 150 €","Buy · €150"),"buyTreat","primary")+uiBtn(L("back"),"close")),"treatBuy"); return;
    }
    const guided={badge:2,box:5,shelf:6,openStore:f.phase==="open"?18:7,bed:19};
    if (f.step>=0 && t.id in guided && f.step!==guided[t.id]) { toast(L("hint")); return; }
    if (t.id==="door" || t.id==="doorOutside") {
      if (t.id==="door") f.innerDoor=!f.innerDoor;
      else if (f.phase==="open") { toast(L("closeStore")); return; }
      else f.door=!f.door;
      fpSound("door",t.x,t.z); save(); return;
    }
    if (t.id==="badge") { f.badge=true; fpSound("pick"); fpTask("badge"); save(); toast(L("access")); return; }
    if (t.id==="computer") { fpTask("computer"); fpSound("computer"); fpComputer(); return; }
    if (t.id==="box") {
      if (f.carry) { f.boxes.unshift(f.carry); f.carry=null; fpSound("drop"); save(); return; }
      if (!f.boxes.length) { toast(L("noBoxes")); return; }
      f.carry=f.boxes.shift(); fpSound("pick"); fpTask("box"); save(); toast(L("carried")); return;
    }
    if (t.id==="shelf") {
      if (!f.carry) { toast(L("empty")); return; }
      if (shelfFor(f.carry.product)!==t.shelf) { toast(L("wrongShelf")); return; }
      const i=f.carry.product, amount=Math.min(12-f.shelves[i],f.carry.qty);
      if (amount<=0) { toast(L("stock")); return; }
      f.shelves[i]+=amount; f.carry.qty-=amount;
      if (!f.carry.qty) f.carry=null;
      fpSound("drop",t.x,t.z); fpTask("shelf"); save(); toast(L("placed")); return;
    }
    if (t.id==="openStore") {
      if (f.phase==="prep") {
        if (!f.badge) { toast(L("cardNeeded")); return; }
        if (!f.shelves.some(v=>v>0)) { toast(L("needStock")); return; }
        f.phase="open"; f.opened=true; f.door=true; f.nextSpawn=0;
        fpTask("openStore"); fpSpawn(performance.now()); fpSound("door"); save(); fpHud(); fpCine("opening");
      } else if (f.phase==="open") {
        if (f.step>=0 && f.step!==18) { toast(L("hint")); return; }
        f.phase="closed"; f.door=false; fpTask("closeStore"); fpSound("door"); save(); fpHud(); toast(L("closing"));
      }
      return;
    }
    if (t.id==="register") { if (state.queue[state.index]) fpRegister(); else toast(L("empty")); return; }
    if (t.id==="dog") { fpTask("dog"); fpInspect("dog"); return; }
    if (t.id==="bed") {
      if (!["closed","bedReady"].includes(f.phase) || state.index<state.queue.length || f.tx) { toast(L("bedLocked")); return; }
      fpTask("bed"); fpCine("night",()=>fpSleep()); return;
    }
  }
  function fpSleep() {
    const f=state.fp; f.phase="sleep"; fpSleepStart=performance.now(); fpRelease(); fpSound("sleep"); save();
    const curtain=$("sleepCurtain"), startPitch=f.pitch, startX=f.x, startZ=f.z;
    curtain.hidden=false;
    const animate=now=>{
      const u=clamp((now-fpSleepStart)/4000,0,1);
      const lay=Math.min(1,u*2), smooth=lay*lay*(3-2*lay);
      f.x=startX+(-5.3-startX)*smooth; f.z=startZ+(10.1-startZ)*smooth;
      f.pitch=startPitch+(1.35-startPitch)*smooth;
      curtain.style.opacity=String(clamp((u-.35)/.5,0,1));
      curtain.style.clipPath="inset("+Math.max(0,(u-.32)/.68*49)+"% 0)";
      if (u<1) requestAnimationFrame(animate);
      else {
        f.pitch=0; f.phase="report"; curtain.hidden=true; curtain.style.clipPath=""; curtain.style.opacity="0";
        save(); fpHud(); fpReportDialog();
      }
    };
    requestAnimationFrame(animate);
  }
  const extraShelf=()=>state.upgrades.some(x=>["stock","area","wholesale"].includes(x));
  function fpOrder(i,requested) {
    const f=state.fp, input=$("qty-"+i);
    if (f.step>=0 && f.step!==4) return false;
    const qty=Number(requested??input?.value);
    if (!Number.isInteger(qty) || qty<1 || qty>12) return false;
    if (!PRODUCTS[i] || (i>=15 && !extraShelf()) ||
      (i===16 && !state.upgrades.includes("wholesale"))) return false;
    if (f.step===4 && (i!==0||qty!==5)) return false;
    const gross=cost(i)*qty, credit=Math.min(cents(f.credit),gross), net=gross-credit;
    if (cents(state.money)<net || f.boxes.length>=24) return false;
    state.money=(cents(state.money)-net)/100; f.credit=(cents(f.credit)-credit)/100;
    f.report.expenses+=net; f.boxes.push({product:i,qty});
    fpTask("order"); fpSound("cash"); save(); fpHud();

    return true;
  }
  function fpComputer(tab="goods") {
    const f=state.fp, count=state.upgrades.includes("wholesale")?17:state.upgrades.includes("stock")?16:15;
    const tabs=uiActions(uiBtn(T("Waren","Goods"),"computerGoods",tab==="goods"?"primary":"")+
      uiBtn(T("Laden-Upgrades","Store upgrades"),"computerUpgrades",tab==="upgrades"?"primary":""));
    let content="";
    if (tab==="goods") {
      content=Array.from({length:count},(_,i)=>'<div class="computer-row"><div><strong>'+esc(productName(i))+
        '</strong><small>'+esc(T("Regal","Shelf"))+" · "+f.shelves[i]+" | "+fpMoney(cost(i))+ '</small></div>'+
        '<label>'+esc(T("Menge","Qty"))+' <input id="qty-'+i+'" type="number" min="1" max="12" value="'+(f.step===4&&i===0?5:1)+'"></label>'+
        uiBtn(T("Bestellen","Order"),"orderItem:"+i)+'</div>').join("");
    } else {
      content=UPGRADES.map((u,i)=>'<div class="computer-row"><div><strong>'+esc(T(u.name,EN_UPGRADES[i]))+
        '</strong><small>'+esc(fpMoney(cents(u.cost)))+'</small></div>'+
        (state.upgrades.includes(u.id)?'<span>'+esc(T("Installiert","Installed"))+'</span>':uiBtn(T("Kaufen","Buy"),"upgradeItem:"+u.id))+'</div>').join("");
    }
    fpOpen(T("Ladencomputer","Store computer"),fpMoney(cents(state.money)),tabs+'<div class="computer-list">'+content+'</div>'+
      uiActions(uiBtn(L("back"),"close","primary")),"computer");
  }
  function fpBuyUpgrade(id) {
    const u=UPGRADES.find(x=>x.id===id), f=state.fp;
    if (!u || state.upgrades.includes(id) || state.money<u.cost) return;
    state.money=(cents(state.money)-cents(u.cost))/100; f.report.expenses+=cents(u.cost);
    state.upgrades.push(id); checkAchievements(); fpSound("cash"); save(); fpHud();

    return true;
  }
  function fpRegister() {
    const f=state.fp,c=state.queue[state.index]; if (!c) return;
    const walk=walks.get(c);
    if (walk && performance.now()-walk.at<walk.duration+800) { toast(T("Der Kunde kommt noch zur Kasse.","The customer is still approaching.")); return; }
    if (!f.tx) f.tx={scanned:[],bagged:[],received:false,returned:0};
    fpPhysicalInit(f.tx,c); fpFocus("register");
  }
  function fpFinishCustomer(deny) {
    const f=state.fp,c=state.queue[state.index],tx=f.tx,r=f.report;
    if (!c || !tx) return;
    if (!state.stats) state.stats={sales:0,catches:0};
    if (f.step>=0 && ((deny && f.step!==17)||(!deny && f.step!==16))) { toast(L("hint")); return; }
    let message;
    if (deny) {
      if (!f.badge) { toast(L("cardNeeded")); return; }
      if (c.anomaly) {
        const reward=cents(Math.round((25+state.day*8)*multiplier()));
        state.money=(cents(state.money)+reward)/100; r.income+=reward; r.caught++; state.stats.catches++; message=L("caught");
      } else {
        const fine=cents(Math.round(65*multiplier())); state.money=(cents(state.money)-fine)/100;
        r.fines+=fine; r.false++; message=L("falseReject");
      }
      fpTask("deny");
    } else {
      if (!tx.received||tx.bagged.length!==c.items.length) return;
      const total=c.items.reduce((s,p)=>s+price(p),0), received=Math.ceil(total/500)*500+(total%500===0?500:0);
      const diff=tx.returned-(received-total);
      if (f.step>=0 && diff!==0) { toast(L("fixChange")); return; }
      if (diff<0) {
        const fine=500-diff;
        state.money=(cents(state.money)-fine)/100; r.fines+=fine; r.false++;
        toast(L("wrongChange"));
        fpAdvanceLine(c);
        fpClose(); save(); return;
      }
      if (c.anomaly) {
        const fine=cents(Math.round(45*multiplier()))+diff;
        state.money=(cents(state.money)-fine)/100; r.fines+=fine; r.missed++; message=L("missed");
      } else {
        state.money=(cents(state.money)+total-diff)/100; r.income+=total; r.expenses+=diff; r.normal++; state.stats.sales++;
        message=L("saleDone")+(diff?" · "+L("overChange"):"");
      }
      for (const p of c.items) f.shelves[p]=Math.max(0,f.shelves[p]-1);
      fpTask("pay");
    }
    fpAdvanceLine(c);
    checkAchievements();
    fpClose(); save(); toast(message); fpSound(deny?"door":"cash");
    if (c.anomaly) fpCine("anomaly");
  }
  function fpAdvanceLine(served) {
    const now=performance.now(),f=state.fp;
    fpDepart(served);
    for (let i=state.index+1;i<state.queue.length;i++) {
      const q=state.queue[i], slot=i-state.index, [x,z]=fpCustomerPosition(q,slot,now);
      const dest=slot===1?[[1.65,1.5],[.35,2.15]]:[[1.65,-.7-(slot-1)*1.13]];
      const via=Math.abs(x-1.65)<.15?[]:[[x,-5.15],[1.65,-5.15]];
      const path=fpPath([[x,z],...via,...dest],2.2);
      walks.set(q,{at:now,duration:path.duration,path});
    }
    state.index++; f.tx=null; f.nextSpawn=now+2500;
    if (state.index>=40) { state.queue=state.queue.slice(state.index); state.index=0; }
    if (f.phase==="closed" && state.index>=state.queue.length) f.phase="bedReady";
  }
  function fpInspect(kind) {
    const c=state.queue[state.index];
    if (!c && kind!=="dog" && kind!=="light") return;
    let html="", title="";
    if (kind==="id") {
      title=L("idTitle");
      html='<div class="row"><canvas id="portrait" width="100" height="120"></canvas><div>'+
        row(L("name"),c.name)+row(L("born"),c.birth)+'</div></div>'+row(L("number"),c.id)+
        row(L("status"),L(c.valid?"valid":"invalid"))+row(L("checkDigit"),String(checksum(Number(c.id.slice(0,6)))));
    } else if (kind==="list") {
      title=L("banned"); html=bannedList().map((n,i)=>row(String(i+1).padStart(2,"0"),n)).join("");
    } else {
      title=L(kind==="dog"?"dogTitle":"lightTitle");
      const signal=Boolean(c && (c.mask&(kind==="dog"?4:8)));
      html='<p>'+L(kind==="dog"?(signal?"growl":"quiet"):(signal?"flicker":"steady"))+'</p>';
      if (signal && kind==="dog") fpSound("growl",-3,4.2);
    }
    if (fpPanel==="register") fpTask(kind);
    html+=uiActions(uiBtn(L("back"),fpPanel==="register"?"registerBack":"close"));
    const back=fpPanel==="register";
    fpOpen(title,L("status"),html,back?"inspectRegister":"inspect");
    if (kind==="id") {
      const canvas=$("portrait");
      if (state.upgrades.includes("lamp")) { canvas.width=180; canvas.height=216; }
      portrait(canvas,c.portrait);
    }
  }
  function fpReportDialog() {
    const f=state.fp,r=f.report||fpReport();
    const rows=[["revenue",fpMoney(r.income)],["expenses",fpMoney(r.expenses+r.fines)],
      ["profit",fpMoney(r.income-r.expenses-r.fines)],["served",String(r.normal+r.caught+r.missed+r.false)],
      ["normal",String(r.normal)],["detected",String(r.caught)],["passed",String(r.missed)],
      ["mistakes",String(r.false+r.missed)],["sales",String(r.normal)],["fines",fpMoney(r.fines)],
      ["balance",fpMoney(cents(state.money))],["goal",fpMoney(cents(state.money))+" / "+fpMoney(15000)]];
    fpOpen(L("reportTitle")+" "+state.day,L("report"),rows.map(([k,v])=>row(L(k),v)).join("")+
      uiActions(uiBtn(L("next"),"nextDay","primary")),"report");
  }
  function fpEnding() {
    fpOpen(L("ending"),L("home"),'<p>'+esc(L("endingText"))+'</p>'+uiActions(uiBtn(L("continue"),"endContinue","primary")),"ending");
  }
  function fpSettings(from) {
    fpReturn=from;
    const range=(k)=>'<div class="row"><label for="p-'+k+'">'+L(k)+'</label><input id="p-'+k+'" data-fppref="'+k+'" type="range" min="0" max="100" value="'+prefs[k]+'"></div>';
    const check=k=>'<div class="row"><label for="p-'+k+'">'+L(k)+'</label><input id="p-'+k+'" data-fppref="'+k+'" type="checkbox" '+(prefs[k]?"checked":"")+'></div>';
    const lang='<div class="row"><label for="lang">'+L("language")+'</label><select id="lang" data-fppref="lang">'+
      '<option value="de" '+(prefs.lang!=="en"?"selected":"")+'>Deutsch</option><option value="en" '+(prefs.lang==="en"?"selected":"")+'>English</option></select></div>';
    fpOpen(L("settings"),L("settings"),lang+'<p>'+L("audio")+'</p>'+["music","ambience","effects"].map(range).join("")+
      '<p>'+L("graphics")+'</p>'+check("grain")+range("intensity")+["crt","vfx","calm","shake"].map(check).join("")+
      uiActions(uiBtn(L(document.fullscreenElement?"windowed":"fullscreen"),"fullscreen")+uiBtn(L("back"),"settingsBack","primary")),"settings");
  }
  function fpFieldGuide() {
    const steps=[
      [T("01 · Vorbereiten","01 · Prepare"),T("Mit WASD bewegen, mit der Maus umsehen. E öffnet oder benutzt Gegenstände. Folge dem goldenen Wegweiser im Tutorial.","Move with WASD, look with the mouse and press E to interact. Follow the golden marker in the tutorial.")],
      [T("02 · Laden führen","02 · Run the store"),T("Nimm den Ausweis und bestelle Waren am Bürocomputer. Dort findest du auch Laden-Upgrades. Hole die Lieferung aus dem Lager, räume sie ins passende Regal und öffne den Laden.","Pick up your badge and order goods at the office computer. Store upgrades are available there too. Carry deliveries from storage to the matching shelf and open the store.")],
      [T("03 · Kasse bedienen","03 · Use the register"),T("An der Kasse Waren mit der Maus über den Scanner in die Tüte ziehen. Geld zum Kassenfach ziehen, Lade öffnen und Münzen zum Rückgeld ziehen. Lade schließen und bestätigen. Prüfe bei Verdacht Ausweis, Liste, Hund und Licht vor dem Verkauf.","At the register, drag items over the scanner into the bag. Drag cash to the till, open the drawer and drag coins to the change tray. Close the drawer and confirm. Check the ID, list, dog and light before a suspicious sale.")],
      [T("04 · Spuren entfernen","04 · Clean the traces"),T("Der Besen steht beim Lager. Mit E aufnehmen und auf Schmutz klicken. Q verstaut ihn. Gehe nach Ladenschluss zum Bett. Für das Goldene Leckerli hast du 42 Tage und brauchst 150 €.","The broom is near storage. Press E to pick it up and click dirt to sweep. Q puts it away. Go to bed after closing. You have 42 days and need €150 for the Golden Treat.")]
    ];
    fpOpen(T("Spielhilfe","Field guide"),T("Anleitung","Guide"),steps.map(([h,p])=>'<div class="guide-step"><strong>'+esc(h)+'</strong><p>'+esc(p)+'</p></div>').join("")+
      uiActions(uiBtn(L("back"),screen==="lobby"?"lobby":"pause","primary")),"fieldGuide");
  }
  const OWNER_DIGEST="b74431b1274e73e4f2ae0123c5008fa21926fcba4e4f19c64c783679e485ccd4";
  function fpOwnerLogin(error="") {
    fpOpen(T("Eigentümermodus","Owner mode"),T("Spielleiter","Director"),
      '<p>'+esc(T("Gib deinen Spielleiter-Code ein.","Enter your director code."))+'</p>'+
      '<div class="owner-fields"><label>'+esc(T("Spielleiter-Code","Director code"))+'<input id="ownerCode" type="password" autocomplete="off" maxlength="128"></label></div>'+
      (error?'<p role="alert">'+esc(error)+'</p>':"")+
      uiActions(uiBtn(T("Öffnen","Open"),"ownerUnlock","primary")+uiBtn(L("back"),"pause")),"ownerLogin");
  }
  async function fpOwnerUnlock() {
    const code=$("ownerCode")?.value||"";
    if (code.length<4) { fpOwnerLogin(T("Bitte mindestens vier Zeichen eingeben.","Enter at least four characters.")); return; }
    if (!globalThis.crypto?.subtle) { fpOwnerLogin(T("Der Code ist in diesem Browser nicht verfügbar.","Code setup is unavailable in this browser.")); return; }
    try {
      const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code));
      const value=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
      if (value!==OWNER_DIGEST) { fpOwnerLogin(T("Code stimmt nicht.","Incorrect code.")); return; }
      ownerUnlocked=true; fpOwnerPanel();
    } catch (_) { fpOwnerLogin(T("Der Code konnte nicht geöffnet werden.","The code could not be opened.")); }
  }
  function fpOwnerPanel() {
    fpOpen(T("Spielleiter","Director"),T("Eigentümermodus","Owner mode"),
      '<p>'+esc(T("Teste Story-Szenen und passe deinen Spielstand an.","Test story scenes and adjust your save."))+'</p>'+
      '<div class="owner-fields"><label>'+esc(T("Geld hinzufügen (€)","Add money (€)"))+'<input id="ownerMoney" type="number" min="1" max="1000000" value="10000"></label></div>'+
      uiActions(uiBtn(T("Geld geben","Add money"),"ownerMoney","primary")+uiBtn(T("Alle Upgrades & Vorräte","All upgrades & stock"),"ownerAll"))+
      '<div class="owner-fields"><label>'+esc(T("Spieletag","Game day"))+'<input id="ownerDay" type="number" min="1" max="42" value="'+Math.min(42,state.day)+'"></label></div>'+
      uiActions(uiBtn(T("Tag setzen","Set day"),"ownerDay")+uiBtn(T("Schmutz entfernen","Clear dirt"),"ownerClean"))+
      '<div class="owner-fields"><label>'+esc(T("Story-Szene","Story scene"))+'<select id="ownerScene">'+
      Object.entries(sceneNames).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join("")+'</select></label></div>'+
      uiActions(uiBtn(T("Szene abspielen","Play scene"),"ownerScene")+uiBtn(T("Sperren","Lock"),"ownerLock")+uiBtn(L("back"),"pause")),"owner");
  }
  function fpSweep() {
    const f=fpStoryData(),s=Math.sin(f.yaw),c=Math.cos(f.yaw);
    const q=f.dirt.map((p,i)=>{const dx=p.x-f.x,dz=p.z-f.z,d=Math.hypot(dx,dz);return {i,d,front:d<.2?1:(dx*s-dz*c)/d};})
      .filter(p=>p.d<2.2 && p.front>.4).sort((a,b)=>a.d-b.d)[0];
    fpActionAt=performance.now();
    if (!q) { toast(T("Schau auf eine Schmutzspur und gehe näher heran.","Face a dirt patch and move closer.")); return; }
    f.dirt.splice(q.i,1); fpSound("paper"); save(); toast(T("Schmutz weggefegt.","Dirt swept away."));
  }
  function fpPause() {
    fpOpen(L("pause"),L("day")+" "+state.day,'<p>'+L("saved")+'</p>'+
      uiActions(uiBtn(L("continue"),"resume","primary")+uiBtn(L("settings"),"pauseSettings")+
      uiBtn(L("achievements"),"achievements")+uiBtn(T("Spielhilfe","Field guide"),"fieldGuide")+
      uiBtn(T("Charakter & Hund","Character & dog"),"customize")+
      uiBtn(ownerUnlocked?T("Spielleiter","Director"):T("Eigentümermodus","Owner mode"),"owner")+uiBtn(L("lobby"),"lobby")),"pause");
  }
  function fpAchievements() {
    const names=[["Erster Verkauf","First sale"],["Aufmerksam","Alert"],["Wachsamer Dienst","Watchful duty"],
      ["Wiedereröffnung","Reopening"],["Neuer Laden","New store"],["Ein Zuhause","A home"]];
    fpOpen(L("achievements"),L("status"),ACHIEVEMENTS.map(([id],i)=>row(T(...names[i]),
      state.achievements.includes(id)?T("Erreicht","Earned"):T("Offen","Locked"))).join("")+
      uiActions(uiBtn(L("back"),"pause")),"achievements");
  }
  function fpToLobby() {
    if (screen==="game") save();
    fpRelease(); document.body.classList.remove("in-world");
    for (const id of ["crosshair","waypoint","interactHint","guide","sleepCurtain"]) $(id).hidden=true;
    lobby(); fpDirty=true; fpLocalize(); fpPanel="";
  }
  function fpDispatch(action) {
    const [a,b]=action.split(":");
    switch(a) {
      case "newConfirm": fpNew(); break;
      case "randomLook": {
        const first=fpPanel==="customFirst",a=fpStoryData().appearance;
        for (const k of ["coat","skin","hair","dog"]) a[k]=rand(0,3);
        if (!first) save(); fpCustomize(first); break;
      }
      case "startStory": save(); fpEnter(true); fpCine("prologue",()=>fpArrival("first")); break;
      case "customize": fpCustomize(false); break;
      case "fieldGuide": fpFieldGuide(); break;
      case "owner": if (ownerUnlocked) fpOwnerPanel(); else fpOwnerLogin(); break;
      case "ownerUnlock": fpOwnerUnlock(); break;
      case "ownerLock": ownerUnlocked=false; fpPause(); break;
      case "ownerMoney": {
        if (!ownerUnlocked) break;
        const n=Number($("ownerMoney").value);
        if (!Number.isFinite(n)||n<1||n>1000000) { toast(T("Bitte einen Betrag zwischen 1 und 1.000.000 eingeben.","Enter an amount between 1 and 1,000,000.")); break; }
        state.money=Math.round((state.money+n)*100)/100; save(); fpHud(); fpOwnerPanel(); break;
      }
      case "ownerAll":
        if (!ownerUnlocked) break;
        state.upgrades=UPGRADES.map(u=>u.id); state.fp.shelves=state.fp.shelves.map(()=>12);
        state.fp.broom=true; state.fp.credit=100;
        save(); fpDirty=true; fpHud(); fpOwnerPanel(); break;
      case "ownerDay": {
        if (!ownerUnlocked) break;
        const n=Number($("ownerDay").value);
        if (!Number.isInteger(n) || n<1 || n>42) { toast(T("Tag 1 bis 42 eingeben.","Enter a day from 1 to 42.")); break; }
        state.day=n; save(); fpHud(); fpOwnerPanel(); break;
      }
      case "ownerClean":
        if (!ownerUnlocked) break;
        fpStoryData().dirt=[]; save(); fpOwnerPanel(); break;
      case "ownerScene": {
        if (!ownerUnlocked) break;
        const name=$("ownerScene").value;
        if (shots[name]) fpCine(name,()=>fpOwnerPanel(),true); break;
      }
      case "buyTreat":
        if (state.fp.story.treat || state.day>42 || state.money<150) {
          toast(T("Kauf derzeit nicht möglich. Prüfe Geld und Frist.","Purchase unavailable. Check your funds and deadline.")); break;
        }
        state.money=(cents(state.money)-15000)/100; state.fp.story.treat=true; checkAchievements(); save(); fpHud();
        fpCine("treat",()=>fpCine("ending")); break;
      case "computerGoods": fpComputer("goods"); break;
      case "computerUpgrades": fpComputer("upgrades"); break;
      case "orderItem": {
        const i=Number(b);
        if (Number.isInteger(i) && fpOrder(i)) { toast(T("Lieferung bereit.","Delivery ready.")); fpComputer("goods"); }
        else toast(T("Bestellung nicht möglich. Menge, Guthaben und Tutorial prüfen.","Order unavailable. Check quantity, funds and tutorial."));
        break;
      }
      case "upgradeItem":
        if (fpBuyUpgrade(b)) { toast(T("Upgrade installiert.","Upgrade installed.")); fpDirty=true; fpComputer("upgrades"); }
        else toast(T("Upgrade derzeit nicht verfügbar.","Upgrade currently unavailable."));
        break;
      case "cashReceive": case "cashDrawer": case "cashCoin": case "cashReset": case "cashFinish": {
        const f=state.fp,tx=f.tx,c=state.queue[state.index];
        if (focusMode!=="register" || !tx || !c || tx.scanned.length!==c.items.length || tx.bagged.length!==c.items.length) break;
        const due=fpCashPaid(c)-c.items.reduce((s,p)=>s+price(p),0);
        if (a==="cashReceive" && !tx.received && (f.step<0 || f.step===14)) {
          tx.received=true; fpTask("receive"); fpSound("cash");
        } else if (a==="cashDrawer" && tx.received) {
          const from=tx.drawer?1:0; tx.drawer=!tx.drawer; if (tx.drawer) tx.drawerUsed=true;
          drawerMotion={at:performance.now(),from,to:tx.drawer?1:0}; fpSound("drawer");
        } else if (a==="cashCoin" && tx.drawer && (f.step<0 || f.step===15)) {
          const n=Number(b);
          if (denominations.includes(n)) {
            tx.returned+=n; fpSound("coin"); if (tx.returned===due) fpTask("change");
          }
        } else if (a==="cashReset" && tx.drawer && (f.step<0 || f.step===15 || f.step===16)) {
          tx.returned=0; if (f.step===16) f.step=15; fpSound("drawer");
        } else if (a==="cashFinish" && tx.received && tx.drawerUsed && !tx.drawer) {
          fpFinishCustomer(false); if (state.queue[state.index]!==c) fpUnfocus();
        }
        save(); changeKey=""; break;
      }
      case "intro": fpClose(); break;
      case "close": fpClose(); break;
      case "registerBack": if (focusMode==="register") { closeModal(); fpPanel="register"; } else fpRegister(); break;
      case "id": case "list": case "dog": case "light": fpInspect(a); break;
      case "settingsBack":
        if (fpReturn==="pause") fpPause();
        else fpClose();
        break;
      case "pauseSettings": fpSettings("pause"); break;
      case "pause": fpPause(); break;
      case "achievements": fpAchievements(); break;
      case "resume": fpClose(); break;
      case "lobby": fpToLobby(); break;
      case "exitDone": fpClose(); break;
      case "fullscreen":
        if (document.fullscreenElement) document.exitFullscreen?.().catch(()=>toast(L("unavailable")));
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>toast(L("unavailable")));
        else toast(L("unavailable"));
        break;
      case "nextDay": {
        const f=state.fp; if (f.phase!=="report") break;
        state.day++; state.phase="day"; state.queue=[]; state.index=0; f.phase="prep"; f.report=fpReport();
        f.x=0; f.z=8.1; f.yaw=0; f.pitch=0; f.stamina=100; f.door=false; f.innerDoor=false; f.opened=false;
        f.tx=null; fpClose(); save(); fpHud(); fpGuide();
        if (state.day===43 && !f.story.treat) fpCine("missed",()=>fpArrival("wake"));
        else fpArrival("wake"); break;
      }
      case "endContinue": {
        const f=state.fp; f.phase=f.previousPhase||"open"; state.phase="day"; fpClose(); save(); break;
      }
    }
  }
  let fpGlitchUntil=0, fpNextGlitch=0, fpGlitchCustomer=null, fpAmbientUntil=0, fpNextAmbient=0;
  function fpVhs(now,w,h,ratio) {
    if (!prefs.vfx) return;
    const c=state.queue[state.index];
    if (c!==fpGlitchCustomer) {
      fpGlitchCustomer=c; fpNextGlitch=now+4500; fpGlitchUntil=0;
    }
    if (c?.anomaly && now>fpNextGlitch) {
      fpGlitchUntil=now+420; fpNextGlitch=now+9000+(c.seed%5)*1700;
      fpSound("electric",.35,2.15);
    }
    if (!fpNextAmbient) fpNextAmbient=now+35000;
    if (now>fpNextAmbient) { fpAmbientUntil=now+160; fpNextAmbient=now+35000+Math.random()*25000; }
    const ambient=now>=fpGlitchUntil && now<fpAmbientUntil, until=ambient?fpAmbientUntil:fpGlitchUntil;
    if (now>=until || !fpCanvas.width || !fpCanvas.height) return;
    const strength=(prefs.calm ? .35 : 1)*(ambient ? .24 : 1), phase=1-(until-now)/(ambient?160:420);
    ctx.save(); ctx.globalAlpha=.72*strength;
    for (let i=0;i<5;i++) {
      const y=Math.floor(((phase*.73+i*.187)%1)*(h-12)), sh=2+(i%3)*3;
      const shift=Math.sin(phase*27+i*3)*12*strength;
      ctx.drawImage(fpCanvas,0,y*ratio,fpCanvas.width,sh*ratio,shift,y,w,sh);
    }
    if ("filter" in ctx) {
      ctx.globalCompositeOperation="screen"; ctx.globalAlpha=.10*strength;
      ctx.filter="sepia(1) saturate(5) hue-rotate(320deg)";
      ctx.drawImage(fpCanvas,3*strength,0,w,h);
      ctx.filter="sepia(1) saturate(5) hue-rotate(125deg)";
      ctx.drawImage(fpCanvas,-3*strength,0,w,h);
    }
    ctx.restore();
  }
  function fpOverlay(inWorld,now) { 
    const ratio=Math.min(1.5,window.devicePixelRatio||1),w=innerWidth,h=innerHeight;
    if (world.width!==Math.round(w*ratio)||world.height!==Math.round(h*ratio)) {
      world.width=Math.round(w*ratio); world.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0); ctx.clearRect(0,0,w,h);
    if (!inWorld || (cine ? cine.shot?.out : state.fp.z< -6)) {
      const sign=(corners,text,color)=>fpQuad(corners,700,70,()=>{
        ctx.fillStyle=color; ctx.font="bold 44px monospace"; ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.fillText(text,350,35); ctx.textBaseline="alphabetic";
      });
      if (fpView.eye[2]<-6.4) sign([[3,4.06,-6.35],[-4,4.06,-6.35],[3,3.55,-6.35]],"WALDSTRASSE 04","#e2cb8d");
      if (fpView.eye[2]>-18.75) sign([[5.4,2.83,-18.76],[9.6,2.83,-18.76],[5.4,2.4,-18.76]],T("GOLDENES LECKERLI","GOLDEN TREATS"),"#f3d37d");
    }
    if (cine) { $("waypoint").hidden=true; $("interactHint").hidden=true; return; }
    if (inWorld) fpVhs(now,w,h,ratio);
    if (!inWorld) { $("waypoint").hidden=true; $("interactHint").hidden=true; return; }
    if (focusMode && !modal) { fpFocusOverlay(now); return; }
    const f=state.fp, goal=fpGoal(), near=fpNear();
    if (!modal && f.phase!=="sleep") {
      $("interactHint").hidden=!near;
      if (near) {
        let label=near.id==="doorOutside"?"door":near.id;
        if (label==="openStore" && f.phase==="open") label="closeStore";
        if (label==="box" && f.carry) label="returnBox";
        const storyLabels={broom:T("Besen aufnehmen","Pick up broom"),treatShop:T("Goldenes Leckerli ansehen","View Golden Treat"),busStop:T("Bushaltestelle","Bus stop")};
        $("interactHint").textContent="[E] "+(storyLabels[label]||L(label));
      }
      if (goal) {
        const innerRoute=!f.innerDoor && (f.z-6)*(goal.z-6)<0;
        const outerRoute=!f.door && (f.z+6)*(goal.z+6)<0;
        const target=innerRoute?{id:"door",x:0,z:f.z>6?6.8:5.2}:
          outerRoute?{id:"door",x:-.5,z:f.z< -6?-6.7:-5.3}:goal;
        const p=fpScreen([target.x,1.8,target.z],fpView), marker=$("waypoint");
        const lateral=dot(sub([target.x,1.8,target.z],fpView.eye),fpView.r);
        const dx=p.d>0?p.x-w/2:(lateral<0?-w*.45:w*.45);
        const dy=p.d>0?p.y-h/2:0;
        const x=clamp(w/2+dx,35,w-35),y=clamp(h/2+dy,65,h-55);
        marker.hidden=false; marker.style.left=x+"px"; marker.style.top=y+"px";
        const angle=Math.atan2(y-h/2,x-w/2)*180/Math.PI+90;
        const off=p.d<=0||Math.abs(x-p.x)>2||Math.abs(y-p.y)>2;
        marker.innerHTML='<b style="transform:rotate('+(off?angle:0)+'deg)">'+(off?"▲":"◆")+'</b>'+esc(target.id==="treatShop"?T("Goldenes Leckerli","Golden Treat"):L(target.id));
      } else $("waypoint").hidden=true;
    } else { $("waypoint").hidden=true; $("interactHint").hidden=true; }
    if (modal || f.phase==="sleep") return;
    // Faceted first-person sleeves and hands, with a carried carton when appropriate.
    const poly=(pts,col)=>{ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));ctx.closePath();ctx.fillStyle=col;ctx.fill();};
    const bob=Math.sin(fpWalk*10)*(prefs.calm?.001:.004)*fpStride;
    const look=fpStoryData().appearance,skin=playerSkins[look.skin]||playerSkins[0],coat=playerCoats[look.coat]||playerCoats[0];
    const reach=Math.sin(clamp((now-fpActionAt)/450,0,1)*Math.PI)*.17;
    poly([[.72,1],[.84-reach,.85+bob-reach],[.91-reach,.86-reach],[1,1]],coat);
    poly([[.83-reach,.87+bob-reach],[.79-reach,.81+bob-reach],[.8-reach,.77+bob-reach],[.85-reach,.78+bob-reach],[.91-reach,.86-reach]],skin);
    poly([[.84-reach,.87+bob-reach],[.85-reach,.8+bob-reach],[.91-reach,.85-reach],[.92-reach,.9-reach]],"#826b55");
    if (f.carry) {
      poly([[.28,.82],[.68,.78],[.79,.9],[.39,.95]],"#9a8055");
      poly([[.39,.95],[.79,.9],[.77,1],[.39,1]],"#715c3c");
      poly([[.28,.82],[.39,.95],[.39,1],[.28,.93]],"#806b49");
    }
    if (f.broom && !f.carry) {
      const swing=Math.sin(clamp((now-fpActionAt)/450,0,1)*Math.PI)*.13;
      poly([[.72,1],[.78,1],[.63-swing,.53],[.61-swing,.54]],"#99774f");
      poly([[.59-swing,.52],[.67-swing,.51],[.69-swing,.56],[.6-swing,.57]],"#87633e");
      for (let i=0;i<8;i++) {
        const x=.592+i*.012-swing;
        poly([[x,.555],[x+.010,.555],[x+.014,.60],[x-.003,.605]],i%2?"#b69a64":"#957746");
      }
    }
  }
  function fpQuad(corners,width,height,paint) {
    const p=corners.map(v=>fpScreen(v,fpView));
    if (p.some(q=>q.d<=.05)) return;
    ctx.save();
    ctx.transform((p[1].x-p[0].x)/width,(p[1].y-p[0].y)/width,
      (p[2].x-p[0].x)/height,(p[2].y-p[0].y)/height,p[0].x,p[0].y);
    ctx.beginPath(); ctx.rect(0,0,width,height); ctx.clip(); paint(); ctx.restore();
  }
  function fpLabel(p,text) {
    const q=fpScreen([p.x,p.y,p.z],fpView); if (q.d<.08) return;
    ctx.save(); ctx.font="bold 11px monospace"; ctx.textAlign="center";
    const width=ctx.measureText(text).width+10;
    ctx.fillStyle="#15170fe8"; ctx.fillRect(q.x-width/2,q.y-15,width,17);
    ctx.fillStyle="#dfc58b"; ctx.fillText(text,q.x,q.y-3); ctx.restore();
  }
  function fpHand(x,y,scale=1) {
    const poly=(pts,color)=>{ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(x+a*scale,y+b*scale):ctx.moveTo(x+a*scale,y+b*scale));ctx.closePath();ctx.fillStyle=color;ctx.fill();};
    poly([[14,65],[42,37],[79,66],[118,160],[43,165]],"#454a38");
    poly([[15,65],[-4,39],[-8,10],[3,4],[16,23],[27,14],[42,20],[55,38],[42,53]],"#a58a70");
    poly([[15,65],[42,53],[55,38],[65,52],[42,72]],"#826b55");
  }
  function fpChangeMenu(tx,c) {
    const el=$("changePanel"),all=tx.scanned.length===c.items.length;
    el.hidden=!all;
    if (!all) return;
    const total=c.items.reduce((s,p)=>s+price(p),0),paid=fpCashPaid(c),due=paid-total;
    const key=[total,paid,tx.bagged.length,tx.received,tx.drawer,tx.returned,state.fp.step].join("|");
    if (key===changeKey) return;
    changeKey=key;
    const bagged=tx.bagged.length===c.items.length;
    const btn=(label,action,disabled=false)=>'<button data-action="fp:'+action+'" '+(disabled?"disabled":"")+'>'+esc(label)+'</button>';
    let controls="";
    if (!bagged) controls='<p>'+esc(T("Scans fertig. Ziehe die Waren noch in die Tüte.","Scanning complete. Drag the items into the bag."))+'</p>';
    else if (!tx.received) controls=btn(T("Geld annehmen","Receive cash"),"cashReceive");
    else {
      controls=btn(tx.drawer?T("Lade schließen","Close drawer"):T("Lade öffnen","Open drawer"),"cashDrawer");
      if (tx.drawer) controls+='<div class="coin-grid">'+denominations.map(n=>btn(fpMoney(n),"cashCoin:"+n)).join("")+'</div>'+
        btn(T("Rückgeld zurücksetzen","Reset change"),"cashReset");
      else if (tx.drawerUsed) controls+=btn(T("Verkauf bestätigen","Confirm sale"),"cashFinish");
    }
    el.innerHTML='<span class="eyebrow">'+esc(T("Kasse · Rückgeld","Register · Change"))+'</span>'+
      '<div class="change-line"><span>'+esc(T("Summe","Total"))+'</span><strong>'+fpMoney(total)+'</strong></div>'+
      '<div class="change-line"><span>'+esc(T("Erhalten","Paid"))+'</span><strong>'+fpMoney(paid)+'</strong></div>'+
      '<div class="change-line"><span>'+esc(T("Rückgeld soll / ist","Change due / given"))+'</span><strong>'+fpMoney(due)+' / '+fpMoney(tx.returned)+'</strong></div>'+
      '<div class="change-actions">'+controls+'</div>';
  }
  function fpFocusOverlay(now) { 
    const hud=$("physicalHud"); hud.hidden=false;
    if (focusMode==="terminal") {
      fpQuad([[-1.21,1.51,10.00],[-1.99,1.51,10.00],[-1.21,1.02,10.00]],640,400,()=>{
        ctx.fillStyle="#101b12"; ctx.fillRect(0,0,640,400);
        ctx.font="19px monospace"; ctx.textAlign="left"; ctx.fillStyle="#a6c58e";
        const lines=terminalLog.flatMap(s=>String(s).match(/.{1,52}/g)||[""]);
        const end=Math.max(0,lines.length-terminalScroll), visible=lines.slice(Math.max(0,end-15),end);
        visible.forEach((s,i)=>ctx.fillText(s,16,27+i*22));
        ctx.fillText("> "+terminalText.slice(-48)+(Math.sin(now/350)>0?"_":" "),16,375);
        ctx.fillStyle="#0003"; for (let y=0;y<400;y+=4) ctx.fillRect(0,y,640,1);
      });
      const key=fpScreen([-1.6,1.0,9.64],fpView);
      if (key.d>0) { const tap=now-fpActionAt<350?Math.sin(now*.04)*3:0; fpHand(key.x-32,key.y+tap,.65); }
      const hint=T("Tippen · Enter bestätigen · Bild auf/ab blättern · Esc verlassen","Type · Enter to run · Page Up/Down to scroll · Esc to leave");
      if (hud.textContent!==hint) hud.textContent=hint;
      return;
    }
    const tx=state.fp.tx,c=state.queue[state.index]; if (!tx||!c) return;
    fpChangeMenu(tx,c);
    const total=c.items.reduce((s,p)=>s+price(p),0), paid=fpCashPaid(c);
    fpQuad([[1.94,1.62,3.825],[2.36,1.62,3.825],[1.94,1.31,3.825]],300,200,()=>{
      ctx.fillStyle="#27351e"; ctx.fillRect(0,0,300,200); ctx.fillStyle="#c1d19a";
      ctx.font="bold 38px monospace"; ctx.textAlign="center";
      ctx.fillText(fpMoney(tx.scanned.reduce((s,i)=>s+price(c.items[i]),0)),150,80);
      ctx.font="21px monospace"; ctx.fillText(tx.received?fpMoney(paid-total):L("total"),150,135);
      if (tx.received) ctx.fillText(fpMoney(tx.returned),150,170);
    });
    const handle=tx.drawer?{x:1.28,y:.70,z:4.97}:counterControls.drawer;
    const labels=[
      [handle,tx.drawer?T("LADE ZU","CLOSE DRAWER"):T("LADE AUF","OPEN DRAWER")],
      [counterControls.deny,L("closeGate")],[counterControls.reset,T("RESET","RESET")],
      [counterControls.pay,L("confirmPay")],[counterControls.bag,L("bagArea")]
    ];
    for (const [p,label] of labels) fpLabel(p,label);
    if (tx.drawer) for (const p of cashSpots()) fpLabel({x:p.x,y:.79,z:p.z},fpMoney(p.value));
    if (tx.bagged.length===c.items.length && !tx.received) fpLabel(counterControls.change,L("receive")+" · "+fpMoney(paid));
    let instruction=T("Ware greifen und über den Scanner ziehen. Danach in die Tüte ziehen.",
      "Grab each item and drag it across the scanner, then into the bag.");
    if (tx.bagged.length===c.items.length && !tx.received) instruction=T("Geld zum Kassenfach ziehen.","Drag the cash to the till.");
    else if (tx.received) instruction=tx.drawer?
      T("Münzen oder Scheine zur Rückgeldablage ziehen. Lade danach schließen.","Drag coins or notes to the change tray. Then close the drawer."):
      T("Lade öffnen, Rückgeld zusammenstellen und bestätigen.","Open the drawer, return change and confirm.");
    const task=state.fp.step>=0?TASKS[state.fp.step]:null;
    const text=instruction+" · F "+L("id")+" · L "+L("list")+" · G "+L("dog")+" · H "+L("light")+" · Esc";
    const hint=(task?T(task[1],task[2])+" · ":"")+text;
    if (hud.textContent!==hint) hud.textContent=hint;
    if (pointerPos) {
      ctx.strokeStyle="#ddc58c"; ctx.lineWidth=1; ctx.beginPath();
      ctx.arc(pointerPos.x,pointerPos.y,held?8:4,0,Math.PI*2); ctx.stroke();
      if (held) fpHand(pointerPos.x+9,pointerPos.y+8,.8);
    }
  }
  function fpTerminalEnter() {
    fpFocus("terminal"); terminalText=""; terminalScroll=0; terminalLog=[T("MARKT DOS 04 · Betriebssystem bereit","MARKET DOS 04 · System ready"),"HELP"];
    terminalLog.push(T("HELP zeigt die Befehle.","HELP lists commands."));
    const input=$("terminalInput"); input.value=""; input.focus();
  }
  function fpTerminalCommand(raw) {
    const text=raw.trim(); if (!text) return;
    terminalScroll=0; terminalLog.push("> "+text);
    const [cmd,a,b]=text.toUpperCase().split(/\s+/), f=state.fp;
    const add=s=>terminalLog.push(String(s));
    const available=state.upgrades.includes("wholesale")?17:state.upgrades.includes("stock")?16:15;
    switch(cmd) {
      case "HELP":
        add("STOCK | ORDER <ID> <1-12>"); add("FINANCE | UPGRADES [ID] | DAYREPORT"); add(T("Bild auf/ab blättert.","Page Up/Down scrolls.")); break;
      case "STOCK":
        for(let i=0;i<available;i++) add(i+" "+productName(i)+" · "+f.shelves[i]+" | "+fpMoney(cost(i))+" / "+fpMoney(price(i))); break;
      case "ORDER": {
        const i=Number(a),n=Number(b);
        if (a===undefined||b===undefined||!Number.isInteger(i)||i<0||i>=available||!fpOrder(i,n))
          add(T("Bestellung abgelehnt. ID, Menge und Guthaben prüfen.","Order refused. Check ID, quantity and funds."));
        else add(T("Lieferung bereit.","Delivery ready.")+" "+productName(i)+" × "+n);
        break;
      }
      case "FINANCE":
        add(L("balance")+" "+fpMoney(cents(state.money))); add(L("goal")+" "+fpMoney(15000)); break;
      case "UPGRADES":
        if (a===undefined) UPGRADES.forEach((u,i)=>add(i+" "+T(u.name,EN_UPGRADES[i])+" "+fpMoney(cents(u.cost))));
        else {
          const i=Number(a),u=Number.isInteger(i)?UPGRADES[i]:null;
          if (u && fpBuyUpgrade(u.id)) add(L("installed"));
          else add(T("Kauf nicht möglich.","Purchase unavailable."));
        }
        break;
      case "DAYREPORT":
        add(L("day")+" "+state.day); add(L("revenue")+" "+fpMoney(f.report.income));
        add(L("expenses")+" "+fpMoney(f.report.expenses+f.report.fines)); add(L("sales")+" "+f.report.normal); break;
      default: add(T("Unbekannter Befehl. HELP eingeben.","Unknown command. Type HELP."));
    }
    if (terminalLog.length>160) terminalLog=terminalLog.slice(-120);
    fpSound("type");
  }
  // Input is shared by the world and accessible computer/register controls.
  document.addEventListener("pointerdown",startAudio);
  document.addEventListener("keydown",startAudio);
  document.addEventListener("click",e=>{
    if (!fpReady) return;
    const b=e.target.closest("button");
    if (b && !b.disabled) {
      if (b.dataset.action?.startsWith("fp:")) { fpDispatch(b.dataset.action.slice(3)); return; }
      switch (b.id) {
        case "play":
          if (validSave()) fpOpen(L("newGame"),L("status"),'<p>'+L("replace")+'</p>'+
            uiActions(uiBtn(L("confirm"),"newConfirm","danger")+uiBtn(L("cancel"),"close")),"confirm");
          else fpNew();
          return;
        case "continue": { const s=validSave(); if (s) { state=s; fpEnter(); } return; }
        case "settings": fpSettings("lobby"); return;
        case "help": fpFieldGuide(); return;
        case "pauseButton": fpPause(); return;
      }
    }
    if (e.target===fpCanvas && screen==="game" && !modal) {
      if (focusMode || arriving || cine) return;
      if (document.pointerLockElement===fpCanvas) { if (state.fp.broom) fpSweep(); else fpInteract(); }
      else if (fpCanvas.requestPointerLock) {
        try { const p=fpCanvas.requestPointerLock(); if (p?.catch) p.catch(()=>toast(L("look"))); }
        catch (_) { toast(L("look")); }
      } else fpInteract();
    }
  });
  document.addEventListener("input",e=>{
    if (!fpReady) return;
    const k=e.target.dataset.fppref;
    if (k) {
      prefs[k]=k==="lang"?e.target.value:e.target.type==="checkbox"?e.target.checked:Number(e.target.value);
      write(PREF,prefs); applyAudio(); applyVisual();
      if (k==="lang") { fpLocalize(); fpSettings(fpReturn); fpGuide(); fpHud(); }
    }
    if (e.target.dataset.qty!==undefined) {
      const i=Number(e.target.dataset.qty),n=clamp(Math.floor(Number(e.target.value)||1),1,12);
      $("cost-"+i).textContent=L("total")+" "+fpMoney(cost(i)*n);
    }
    if (e.target.dataset.look) {
      const k=e.target.dataset.look;
      if (["coat","skin","hair","dog"].includes(k)) {
        fpStoryData().appearance[k]=clamp(Number(e.target.value)||0,0,3);
        fpPreview(); if (fpPanel!=="customFirst") save();
      }
    }
  });
  document.addEventListener("keydown",e=>{
    if (!fpReady || e.repeat) return;
    if (e.code==="Escape") {
      if (modal) {
        if (fpPanel==="settings") fpDispatch("settingsBack");
        else if (fpPanel==="inspectRegister") fpDispatch("registerBack");
        else if (!["report","ending"].includes(fpPanel)) fpClose();
      } else if (screen==="game") fpPause();
      return;
    }
    if (modal || screen!=="game" || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (["KeyW","KeyA","KeyS","KeyD","ShiftLeft","ShiftRight","ArrowLeft","ArrowRight"].includes(e.code)) {
      e.preventDefault(); keys.add(e.code);
    }
    if (e.code==="KeyE") { e.preventDefault(); fpInteract(); }
    if (e.code==="KeyQ" && state.fp.broom) {
      state.fp.broom=false; save(); toast(T("Besen verstaut.","Broom put away."));
    }
  });
  document.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>keys.clear());
  document.addEventListener("mousemove",e=>{
    if (!fpReady || screen!=="game" || modal || focusMode || arriving) return;
    if (document.pointerLockElement!==fpCanvas && !(e.buttons===1 && e.target===fpCanvas)) return;
    const f=state.fp, dx=clamp(e.movementX||0,-100,100),dy=clamp(e.movementY||0,-100,100);
    f.yaw+=dx*.0023; f.pitch=clamp(f.pitch-dy*.0023,-1.35,1.35);
    if (f.step===1) { f.tutorialLook+=Math.abs(dx)+Math.abs(dy); if (f.tutorialLook>20) fpTask("look"); }
  });
  document.addEventListener("pointerlockchange",()=>{
    const was=locked; locked=document.pointerLockElement===fpCanvas;
    if (was && !locked && screen==="game" && !modal && !focusMode && !arriving && !cine && state.fp.phase!=="sleep") fpPause();
  });
  document.addEventListener("fullscreenchange",()=>{ if (fpReady && fpPanel==="settings") fpSettings(fpReturn); });
  document.addEventListener("pointerdown",e=>{
    if (focusMode==="register" && e.target===fpCanvas) fpPhysicalDown(e);
    if (focusMode==="terminal" && e.target===fpCanvas) $("terminalInput").focus();
  });
  document.addEventListener("pointermove",fpPhysicalMove);
  document.addEventListener("pointerup",e=>fpPhysicalUp(e));
  document.addEventListener("pointercancel",e=>fpPhysicalUp(e,true));
  $("terminalInput").addEventListener("input",e=>{ terminalText=e.target.value; fpActionAt=performance.now(); fpSound("type"); });
  $("skipScene").addEventListener("click",fpCineEnd);
  document.addEventListener("keydown",e=>{
    if (!cine) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code==="Escape" || e.code==="Space") fpCineEnd();
  },true);
  document.addEventListener("keydown",e=>{
    if (arriving) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (!focusMode || modal) return;
    if (e.code==="Escape") { e.preventDefault(); e.stopImmediatePropagation(); fpUnfocus(); return; }
    if (focusMode==="terminal") {
      if (e.code==="PageUp" || e.code==="PageDown") {
        e.preventDefault(); e.stopImmediatePropagation();
        const count=terminalLog.flatMap(s=>String(s).match(/.{1,52}/g)||[""]).length;
        terminalScroll=clamp(terminalScroll+(e.code==="PageUp"?12:-12),0,Math.max(0,count-15)); return;
      }
      if (e.code==="Enter") {
        e.preventDefault(); e.stopImmediatePropagation();
        fpTerminalCommand(terminalText); terminalText=""; $("terminalInput").value="";
      }
      return;
    }
    const kind={KeyF:"id",KeyL:"list",KeyG:"dog",KeyH:"light"}[e.code];
    if (kind) { e.preventDefault(); e.stopImmediatePropagation(); fpInspect(kind); }
    else { e.preventDefault(); e.stopImmediatePropagation(); }
  },true);
  // Boot after all systems and data tables have been initialized.
  prefs.lang=prefs.lang==="en"?"en":"de";
  fpReady=true; state.fp=fpFresh();
  applyVisual(); lobby(); fpLocalize();
  if (fpInitGL()) { requestAnimationFrame(fpDrawWorld); requestAnimationFrame(grainFrame); }
  else {
    $("play").disabled=true; $("continue").disabled=true;
    showModal(T("WebGL nicht verfügbar","WebGL unavailable"),L("status"),
      '<p>'+esc(T("Für die 3D-Ansicht wird WebGL im Browser benötigt.","The 3D view requires WebGL in your browser."))+'</p>');
  }
})();
