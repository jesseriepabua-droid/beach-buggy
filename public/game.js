// TIKI TURBO 4D — Realistic 3D PBR + 4D Dynamic Weather/Time-of-Day + 8-Player Render WebSockets

const socket = io();

const BUGGY_META = {
  blaze:     { label: 'Volcano Blaze',   hex: 0xff4d2e, css: '#ff4d2e', accent: 0xffd000, skill: 'NITRO ERUPTION [S]' },
  phantom:   { label: 'Tiki Phantom',    hex: 0x8b5cf6, css: '#8b5cf6', accent: 0x38bdf8, skill: 'PHASE WARP [S]' },
  crusher:   { label: 'Coconut Crusher', hex: 0x10b981, css: '#10b981', accent: 0xf59e0b, skill: 'SHOCKWAVE TOTEM [S]' },
  tide:      { label: 'Tsunami Tide',    hex: 0x0ea5e9, css: '#0ea5e9', accent: 0xf43f5e, skill: 'HYDRO SURGE [S]' },
  volt:      { label: 'Thunder Buggy',   hex: 0xeab308, css: '#eab308', accent: 0x38bdf8, skill: 'EMP LIGHTNING [S]' },
  sandstorm: { label: 'Dune Viper',      hex: 0xf97316, css: '#f97316', accent: 0xfef08a, skill: 'SAND VORTEX [S]' }
};

let selectedBuggy = 'blaze';
let roomData = null;
let currentTrack = null;

// UI References
const menuScreen = document.getElementById('menuScreen');
const lobbyScreen = document.getElementById('lobbyScreen');
const gameContainer = document.getElementById('gameContainer');
const finishOverlay = document.getElementById('finishOverlay');
const countdownBanner = document.getElementById('countdownBanner');
const menuError = document.getElementById('menuError');

// Auto-fill invite link (?join=CODE)
window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const code = (params.get('join') || '').trim().toUpperCase();
  if (code.length === 5) {
    document.getElementById('roomCodeInput').value = code;
  }
});

document.querySelectorAll('.buggy-card').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.buggy-card').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedBuggy = btn.dataset.buggy;
  });
});

document.getElementById('createBtn').addEventListener('click', () => {
  const name = document.getElementById('playerName').value.trim() || 'HostRacer';
  const trackKey = document.getElementById('trackSelect').value;
  socket.emit('createRoom', { name, buggyType: selectedBuggy, trackKey }, (res) => {
    if (res && res.ok) {
      roomData = res.room;
      currentTrack = res.track;
      enterLobby();
    }
  });
});

document.getElementById('joinBtn').addEventListener('click', () => {
  const name = document.getElementById('playerName').value.trim() || 'Racer';
  const code = document.getElementById('roomCodeInput').value.trim().toUpperCase();
  socket.emit('joinRoom', { code, name, buggyType: selectedBuggy }, (res) => {
    if (!res || !res.ok) {
      menuError.textContent = (res && res.error) || 'Could not join room.';
    } else {
      menuError.textContent = '';
      roomData = res.room;
      currentTrack = res.track;
      enterLobby();
    }
  });
});

document.getElementById('copyLinkBtn').addEventListener('click', () => {
  if (!roomData) return;
  const url = `${window.location.origin}${window.location.pathname}?join=${roomData.code}`;
  navigator.clipboard.writeText(url).then(() => {
    document.getElementById('copyFeedback').textContent = '✓ Invite link copied! Send it to up to 7 friends!';
  }).catch(() => {
    document.getElementById('copyFeedback').textContent = 'Share URL: ' + url;
  });
});

document.getElementById('addBotBtn').addEventListener('click', () => socket.emit('addBot'));
document.getElementById('startRaceBtn').addEventListener('click', () => socket.emit('startRace'));
document.getElementById('backLobbyBtn').addEventListener('click', () => socket.emit('returnToLobby'));

function enterLobby() {
  menuScreen.classList.add('hidden');
  gameContainer.classList.add('hidden');
  finishOverlay.classList.add('hidden');
  lobbyScreen.classList.remove('hidden');
  renderLobby();
}

function renderLobby() {
  if (!roomData) return;
  document.getElementById('lobbyCode').textContent = roomData.code;
  document.getElementById('lobbyCount').textContent = `${roomData.players.length} / 8 Players`;
  if (currentTrack) {
    document.getElementById('lobbyTrackName').textContent = `TRACK: ${currentTrack.name.toUpperCase()}`;
  }

  const isHost = roomData.hostId === socket.id;
  document.getElementById('addBotBtn').classList.toggle('hidden', !isHost || roomData.players.length >= 8);
  document.getElementById('startRaceBtn').classList.toggle('hidden', !isHost);
  document.getElementById('waitingHostMsg').classList.toggle('hidden', isHost);

  const list = document.getElementById('lobbyPlayerList');
  list.innerHTML = '';
  roomData.players.forEach((p, i) => {
    const meta = BUGGY_META[p.buggyType] || BUGGY_META.blaze;
    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = `
      <span>#${i + 1} ${p.name} ${p.id === roomData.hostId ? '👑' : ''}</span>
      <span style="color:${meta.css}">${meta.label}</span>
    `;
    list.appendChild(row);
  });
}

socket.on('roomUpdated', (room) => {
  roomData = room;
  if (room.state === 'lobby') enterLobby();
});

socket.on('trackChanged', ({ room, track }) => {
  roomData = room;
  currentTrack = track;
  renderLobby();
});

socket.on('raceCountdown', ({ room, track }) => {
  roomData = room;
  currentTrack = track;
  lobbyScreen.classList.add('hidden');
  finishOverlay.classList.add('hidden');
  gameContainer.classList.remove('hidden');
  boot4DWorld(room.trackKey, currentTrack);

  let count = 3;
  countdownBanner.textContent = count;
  countdownBanner.classList.remove('hidden');
  const timer = setInterval(() => {
    count--;
    if (count > 0) countdownBanner.textContent = count;
    else if (count === 0) countdownBanner.textContent = 'GO!';
    else {
      countdownBanner.classList.add('hidden');
      clearInterval(timer);
    }
  }, 800);
});

socket.on('raceStarted', (room) => { roomData = room; });

socket.on('gameState', (room) => {
  roomData = room;
  updateHUD();
  if (room.state === 'finished') showFinishPodium();
});

// Controls
const keys = { left: false, right: false, brake: false, drive: false };

window.addEventListener('keydown', (e) => {
  if (document.activeElement.tagName === 'INPUT') return;
  const code = e.code;
  let changed = false;

  if (code === 'KeyA' || code === 'ArrowLeft') { if (!keys.left) { keys.left = true; changed = true; } }
  if (code === 'KeyD' || code === 'ArrowRight') { if (!keys.right) { keys.right = true; changed = true; } }
  if (code === 'ShiftLeft' || code === 'KeyB' || code === 'ArrowDown') { if (!keys.brake) { keys.brake = true; changed = true; } }
  if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
    if (code === 'Space') e.preventDefault();
    if (!keys.drive) { keys.drive = true; changed = true; }
  }
  if (code === 'KeyS') {
    socket.emit('playerInput', { ...keys, skill: true });
    return;
  }

  if (changed) socket.emit('playerInput', { ...keys, skill: false });
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  let changed = false;

  if (code === 'KeyA' || code === 'ArrowLeft') { keys.left = false; changed = true; }
  if (code === 'KeyD' || code === 'ArrowRight') { keys.right = false; changed = true; }
  if (code === 'ShiftLeft' || code === 'KeyB' || code === 'ArrowDown') { keys.brake = false; changed = true; }
  if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') { keys.drive = false; changed = true; }

  if (changed) socket.emit('playerInput', { ...keys, skill: false });
});

function updateHUD() {
  if (!roomData) return;
  const sorted = [...roomData.players].sort((a, b) => b.progress - a.progress);
  const rank = sorted.findIndex(p => p.id === socket.id) + 1;
  const me = roomData.players.find(p => p.id === socket.id) || sorted[0];
  if (!me) return;

  const meta = BUGGY_META[me.buggyType] || BUGGY_META.blaze;
  document.getElementById('hudRank').textContent = `POS ${rank} / ${roomData.players.length}`;
  document.getElementById('hudLap').textContent = `LAP ${Math.min(me.lap, roomData.lapsTotal)} / ${roomData.lapsTotal}`;

  const phase = roomData.weatherPhase || 0;
  const weatherLabel = phase < 0.35 ? '☀️ TROPICAL SUN' : phase < 0.65 ? '🌅 GOLDEN SUNSET' : phase < 0.85 ? '⛈️ MONSOON STORM' : '🌌 STARLIGHT AURORA';
  document.getElementById('hudWeather').textContent = `${weatherLabel} • CODE: ${roomData.code}`;

  document.getElementById('hudSkillName').textContent = meta.skill;
  document.getElementById('hudSkillPct').textContent = `${me.skillCharge}%`;
  document.getElementById('hudSkillFill').style.width = `${me.skillCharge}%`;

  const itemMap = { turbo: '🔥 NITRO', shield: '🛡️ TIKI SHIELD', coconut: '🥥 HOMING NUT', oil: '🛢️ CRAB OIL' };
  document.getElementById('hudItemIcon').textContent = me.heldPowerup ? itemMap[me.heldPowerup] : 'EMPTY';
  document.getElementById('hudSpeed').textContent = Math.max(0, Math.round(me.speed * 1.75));
}

function showFinishPodium() {
  finishOverlay.classList.remove('hidden');
  const isHost = roomData.hostId === socket.id;
  document.getElementById('backLobbyBtn').classList.toggle('hidden', !isHost);

  const sorted = [...roomData.players].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });

  const list = document.getElementById('podiumList');
  list.innerHTML = '';
  sorted.forEach((p, idx) => {
    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = `
      <span>${medal} ${p.name}</span>
      <span>${p.finished ? p.finishTime.toFixed(2) + 's' : 'Racing...'}</span>
    `;
    list.appendChild(row);
  });
}

// ==========================================
// 4D REALISTIC PBR RENDERER (3D SPACE + 4TH DIMENSION DYNAMIC WEATHER/LIGHTING & TIRE SPRAY)
// ==========================================
let scene, camera, renderer, worldGroup, sunLight, hemiLight, rainSystem;
let buggyMeshes = new Map();
let itemBoxMeshes = new Map();
let hazardMeshes = new Map();
let projectileMeshes = [];
let particlePool = [];
let camPos = new THREE.Vector3(0, 15, 240);
let camLookAt = new THREE.Vector3(0, 2, 220);

function createProceduralSurface(theme) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');

  if (theme === 'sand') {
    ctx.fillStyle = '#f3cf86';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(180,120,40,0.12)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
  } else if (theme === 'lava') {
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * 256, 0);
      ctx.lineTo(Math.random() * 256, 256);
      ctx.stroke();
    }
  } else if (theme === 'ice') {
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 20; i++) {
      ctx.strokeRect(Math.random() * 220, Math.random() * 220, 32, 32);
    }
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 248);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function boot4DWorld(trackKey, track) {
  const mount = document.getElementById('threeMount');
  if (!renderer) {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x5ec8f8);
    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 1400);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (e) {
      document.getElementById('webglError').classList.remove('hidden');
      return;
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    hemiLight = new THREE.HemisphereLight(0xfff8e7, 0xd4a359, 0.78);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfff1d6, 1.3);
    sunLight.position.set(220, 320, 180);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.left = -420;
    sunLight.shadow.camera.right = 420;
    sunLight.shadow.camera.top = 420;
    sunLight.shadow.camera.bottom = -420;
    scene.add(sunLight);

    // 4D Dynamic Monsoon Rain Particle System
    const rainGeo = new THREE.BufferGeometry();
    const rainCount = 1800;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount * 3; i += 3) {
      rainPos[i] = (Math.random() - 0.5) * 900;
      rainPos[i + 1] = Math.random() * 140;
      rainPos[i + 2] = (Math.random() - 0.5) * 900;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    rainSystem = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.75, transparent: true, opacity: 0.0 })
    );
    scene.add(rainSystem);

    requestAnimationFrame(animate4D);
  }

  if (worldGroup) scene.remove(worldGroup);
  worldGroup = new THREE.Group();
  scene.add(worldGroup);
  itemBoxMeshes.clear();

  const isVolcano = trackKey === 'magmaCaldera';
  const isIce = trackKey === 'glacierLagoon';
  const isNeon = trackKey === 'neonHarbor';

  // Surrounding Sea / Lava / Void
  const seaColor = isVolcano ? 0xdc2626 : isIce ? 0x0284c7 : isNeon ? 0x090d1f : 0x0284c7;
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(3000, 3000),
    new THREE.MeshStandardMaterial({ color: seaColor, roughness: 0.25, metalness: 0.15 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -1.2;
  worldGroup.add(sea);

  // Island Ground
  const groundTex = createProceduralSurface(isVolcano ? 'lava' : isIce ? 'ice' : isNeon ? 'neon' : 'sand');
  const ground = new THREE.Mesh(
    new THREE.CylinderGeometry(470, 490, 2.4, 48),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.85 })
  );
  ground.position.y = -1.2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 3D Closed Track Ribbon
  const curvePts = track.waypoints.map(w => new THREE.Vector3(w.x, 0.14, w.z));
  const curve = new THREE.CatmullRomCurve3(curvePts, true, 'catmullrom', 0.25);
  buildTrackRibbon(curve, track.trackHalfWidth * 2, isNeon ? 0x0f172a : 0x334155, 0.14, true);
  buildTrackRibbon(curve, track.trackHalfWidth * 2 + 4, isNeon ? 0x38bdf8 : 0xef4444, 0.07, false);

  // Start/Finish Arch
  const startWp = track.waypoints[0];
  const arch = new THREE.Group();
  arch.position.set(startWp.x, 0, startWp.z);
  const pMat = new THREE.MeshStandardMaterial({ color: isNeon ? 0x38bdf8 : 0x78350f, roughness: 0.6 });
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 18, 12), pMat);
  p1.position.set(0, 9, -20);
  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 18, 12), pMat);
  p2.position.set(0, 9, 20);
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 4.0, 42),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.4 })
  );
  banner.position.set(0, 17, 0);
  arch.add(p1, p2, banner);
  worldGroup.add(arch);

  // Boost Pads
  track.boostPads.forEach(pad => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.25, 9),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.75 })
    );
    m.position.set(pad.x, 0.2, pad.z);
    m.rotation.y = -pad.angle;
    worldGroup.add(m);
  });

  // Mystery Tiki Orbs
  track.itemBoxes.forEach(box => {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.7, 1),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8, roughness: 0.15 })
    );
    orb.position.set(box.x, 3.2, box.z);
    worldGroup.add(orb);
    itemBoxMeshes.set(box.id, orb);
  });

  // Track-specific Landmark Scenery
  const centerLandmark = new THREE.Mesh(
    new THREE.ConeGeometry(75, 88, 24),
    new THREE.MeshStandardMaterial({ color: isIce ? 0xe0f2fe : isNeon ? 0x1e293b : 0x475569, roughness: 0.9 })
  );
  centerLandmark.position.set(10, 44, 40);
  centerLandmark.castShadow = true;
  worldGroup.add(centerLandmark);

  // Snap camera immediately behind player's starting grid position & ensure canvas size is updated
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const me = roomData && (roomData.players.find(p => p.id === socket.id) || roomData.players[0]);
  if (me) {
    camPos.set(me.x - Math.cos(me.angle) * 18.5, 8.8, me.z - Math.sin(me.angle) * 18.5);
    camLookAt.set(me.x + Math.cos(me.angle) * 16, 2.6, me.z + Math.sin(me.angle) * 16);
    camera.position.copy(camPos);
    camera.lookAt(camLookAt);
  }
  renderer.render(scene, camera);
}

function buildTrackRibbon(curve, width, colorHex, yHeight, receiveShadow) {
  const divisions = 260;
  const pts = curve.getSpacedPoints(divisions);
  const positions = [];
  const indices = [];

  for (let i = 0; i <= divisions; i++) {
    const p = pts[i];
    const tangent = curve.getTangentAt(i / divisions).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);

    const left = p.clone().addScaledVector(normal, width / 2);
    const right = p.clone().addScaledVector(normal, -width / 2);

    positions.push(left.x, yHeight, left.z);
    positions.push(right.x, yHeight, right.z);

    if (i < divisions) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.82 }));
  mesh.receiveShadow = receiveShadow;
  worldGroup.add(mesh);
}

function create3DBuggy(buggyType, name) {
  const meta = BUGGY_META[buggyType] || BUGGY_META.blaze;
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: meta.hex, roughness: 0.32, metalness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: meta.accent, roughness: 0.35, metalness: 0.35 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.5, 3.4), bodyMat);
  chassis.position.y = 1.6;
  chassis.castShadow = true;
  root.add(chassis);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 2.8), accentMat);
  hood.position.set(2.5, 1.5, 0);
  hood.rotation.z = -0.18;
  root.add(hood);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 3.8), accentMat);
  wing.position.set(-3.1, 3.2, 0);
  root.add(wing);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
  );
  helmet.position.set(-0.1, 3.0, 0);
  root.add(helmet);

  const tireGeo = new THREE.CylinderGeometry(1.15, 1.15, 1.05, 16);
  tireGeo.rotateX(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

  const wFL = new THREE.Mesh(tireGeo, tireMat); wFL.position.set(2.1, 1.15, -2.1);
  const wFR = new THREE.Mesh(tireGeo, tireMat); wFR.position.set(2.1, 1.15, 2.1);
  const wRL = new THREE.Mesh(tireGeo, tireMat); wRL.position.set(-2.1, 1.15, -2.2);
  const wRR = new THREE.Mesh(tireGeo, tireMat); wRR.position.set(-2.1, 1.15, 2.2);
  root.add(wFL, wFR, wRL, wRR);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 3.5, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  flame.rotation.z = Math.PI / 2;
  flame.position.set(-4.6, 1.7, 0);
  flame.visible = false;
  root.add(flame);

  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, wireframe: true })
  );
  shield.position.y = 2.0;
  shield.visible = false;
  root.add(shield);

  // Floating Nameplate
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(16, 10, 224, 44);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(name, 128, 40);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
  sprite.position.set(0, 5.4, 0);
  sprite.scale.set(8, 2, 1);
  root.add(sprite);

  return { root, chassis, wheels: [wFL, wFR, wRL, wRR], frontWheels: [wFL, wFR], flame, shield, bodyMat, buggyType };
}

function animate4D() {
  requestAnimationFrame(animate4D);
  if (!roomData || gameContainer.classList.contains('hidden')) return;

  const now = performance.now() * 0.001;

  // 4D Environment Evolution (Dynamic Sun Angle, Sky Color & Monsoon Rain)
  const phase = roomData.weatherPhase || 0;
  const sunAngle = phase * Math.PI * 2;
  sunLight.position.set(Math.cos(sunAngle) * 280, Math.max(80, Math.sin(sunAngle) * 320 + 160), 180);

  if (!scene.background) scene.background = new THREE.Color(0x5ec8f8);
  if (phase < 0.35) {
    scene.background.setHex(0x5ec8f8);
    scene.fog = new THREE.FogExp2(0x87d7fa, 0.0014);
    rainSystem.material.opacity = 0;
  } else if (phase < 0.65) {
    scene.background.setHex(0xfb923c);
    scene.fog = new THREE.FogExp2(0xfdba74, 0.0018);
    rainSystem.material.opacity = 0;
  } else if (phase < 0.85) {
    scene.background.setHex(0x1e293b);
    scene.fog = new THREE.FogExp2(0x334155, 0.0026);
    rainSystem.material.opacity = 0.75;
    rainSystem.position.y = (rainSystem.position.y - 2.2 + 140) % 140;
  } else {
    scene.background.setHex(0x090d1f);
    scene.fog = new THREE.FogExp2(0x1e1b4b, 0.0018);
    rainSystem.material.opacity = 0;
  }

  itemBoxMeshes.forEach((orb, id) => {
    const onCd = roomData.itemCooldowns && roomData.itemCooldowns[id];
    orb.visible = !onCd;
    orb.rotation.y = now * 2.4;
    orb.position.y = 3.2 + Math.sin(now * 4 + id) * 0.45;
  });

  const activeIds = new Set();
  for (const p of roomData.players) {
    activeIds.add(p.id);
    let entry = buggyMeshes.get(p.id);
    if (!entry || entry.buggyType !== p.buggyType) {
      if (entry) scene.remove(entry.root);
      entry = create3DBuggy(p.buggyType, p.name);
      scene.add(entry.root);
      buggyMeshes.set(p.id, entry);
    }

    entry.root.position.x += (p.x - entry.root.position.x) * 0.35;
    entry.root.position.z += (p.z - entry.root.position.z) * 0.35;
    entry.root.rotation.y = -p.angle;

    const bounce = Math.abs(p.speed) > 2 ? Math.sin(now * 28) * 0.14 : 0;
    entry.chassis.position.y = 1.6 + bounce;
    entry.chassis.rotation.x = p.steerVisual * 0.15;

    entry.wheels.forEach(w => { w.rotation.z -= p.speed * 0.015; });
    entry.frontWheels.forEach(fw => { fw.rotation.y = p.steerVisual * 0.42; });

    entry.flame.visible = p.boostTimer > 0;
    entry.shield.visible = p.shieldTimer > 0;

    const isPhasing = p.buggyType === 'phantom' && p.skillActiveTimer > 0;
    entry.bodyMat.transparent = isPhasing;
    entry.bodyMat.opacity = isPhasing ? 0.38 : 1.0;

    // Emit dynamic sand/tire dust particles while driving fast
    if (Math.abs(p.speed) > 35 && Math.random() < 0.35) {
      const dust = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.45 })
      );
      dust.position.set(p.x - Math.cos(p.angle) * 3.5, 0.5, p.z - Math.sin(p.angle) * 3.5);
      scene.add(dust);
      particlePool.push({ mesh: dust, vy: 1.8, ttl: 0.35 });
    }
  }

  for (const [id, entry] of buggyMeshes.entries()) {
    if (!activeIds.has(id)) {
      scene.remove(entry.root);
      buggyMeshes.delete(id);
    }
  }

  particlePool = particlePool.filter(pt => {
    pt.ttl -= 0.016;
    pt.mesh.position.y += pt.vy * 0.016;
    pt.mesh.material.opacity = Math.max(0, pt.ttl * 1.2);
    if (pt.ttl <= 0) { scene.remove(pt.mesh); return false; }
    return true;
  });

  // Hazards
  const activeHaz = new Set();
  (roomData.hazards || []).forEach(h => {
    activeHaz.add(h.id);
    let m = hazardMeshes.get(h.id);
    if (!m) {
      if (h.type === 'lava') {
        m = new THREE.Mesh(
          new THREE.CylinderGeometry(h.radius, h.radius, 0.3, 18),
          new THREE.MeshStandardMaterial({ color: 0xff3b00, emissive: 0xdc2626, emissiveIntensity: 0.85 })
        );
      } else if (h.type === 'oil') {
        m = new THREE.Mesh(
          new THREE.CylinderGeometry(h.radius, h.radius, 0.25, 18),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 })
        );
      } else {
        m = new THREE.Mesh(
          new THREE.RingGeometry(2, h.radius, 32),
          new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
        );
        m.rotation.x = -Math.PI / 2;
      }
      m.position.set(h.x, 0.22, h.z);
      scene.add(m);
      hazardMeshes.set(h.id, m);
    }
    if (h.type === 'shockwave') {
      const s = Math.max(0.1, 1 - h.ttl / 0.75);
      m.scale.set(s, s, 1);
    }
  });
  for (const [id, m] of hazardMeshes.entries()) {
    if (!activeHaz.has(id)) {
      scene.remove(m);
      hazardMeshes.delete(id);
    }
  }

  // Projectiles
  while (projectileMeshes.length < (roomData.projectiles || []).length) {
    const coco = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x5c2d0c, roughness: 0.85 })
    );
    scene.add(coco);
    projectileMeshes.push(coco);
  }
  projectileMeshes.forEach((m, i) => {
    const proj = (roomData.projectiles || [])[i];
    if (proj) {
      m.visible = true;
      m.position.set(proj.x, 2.0, proj.z);
      m.rotation.x += 0.25;
    } else {
      m.visible = false;
    }
  });

  // Dynamic Chase Camera
  const me = roomData.players.find(p => p.id === socket.id) || roomData.players[0];
  if (me) {
    const backDist = me.boostTimer > 0 ? 22 : 18.5;
    const desiredCam = new THREE.Vector3(
      me.x - Math.cos(me.angle) * backDist,
      8.8,
      me.z - Math.sin(me.angle) * backDist
    );
    const desiredLook = new THREE.Vector3(
      me.x + Math.cos(me.angle) * 16,
      2.6,
      me.z + Math.sin(me.angle) * 16
    );
    camPos.lerp(desiredCam, 0.18);
    camLookAt.lerp(desiredLook, 0.24);
    camera.position.copy(camPos);
    camera.lookAt(camLookAt);
  }

  renderMinimap();
  renderer.render(scene, camera);
}

function renderMinimap() {
  if (!currentTrack) return;
  const mini = document.getElementById('minimapCanvas');
  const ctx = mini.getContext('2d');
  ctx.clearRect(0, 0, mini.width, mini.height);

  const scaleX = mini.width / 860;
  const scaleZ = mini.height / 580;
  const toX = (x) => (x + 430) * scaleX;
  const toZ = (z) => (z + 290) * scaleZ;

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  currentTrack.waypoints.forEach((w, i) => (i === 0 ? ctx.moveTo(toX(w.x), toZ(w.z)) : ctx.lineTo(toX(w.x), toZ(w.z))));
  ctx.closePath();
  ctx.stroke();

  (roomData.players || []).forEach(p => {
    const meta = BUGGY_META[p.buggyType] || BUGGY_META.blaze;
    ctx.fillStyle = p.id === socket.id ? '#fde047' : meta.css;
    ctx.beginPath();
    ctx.arc(toX(p.x), toZ(p.z), p.id === socket.id ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
}
