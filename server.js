const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling'],
  pingInterval: 10000,
  pingTimeout: 20000
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, service: 'tiki-turbo-4d-v2', rooms: rooms.size });
});

const rooms = new Map();

const BUGGY_SPECS = {
  blaze:     { name: 'Volcano Blaze',   topSpeed: 94, accel: 85, handling: 2.75, skillName: 'Nitro Eruption + 3 Lava Mines' },
  phantom:   { name: 'Tiki Phantom',    topSpeed: 91, accel: 88, handling: 2.95, skillName: 'Phase Warp + Ghost Cloak' },
  crusher:   { name: 'Coconut Crusher', topSpeed: 89, accel: 82, handling: 2.60, skillName: '3D Seismic Shockwave Ring' },
  tide:      { name: 'Tsunami Tide',    topSpeed: 92, accel: 86, handling: 3.15, skillName: 'Hydro Surge + Crab Oil Slick' },
  volt:      { name: 'Thunder Buggy',   topSpeed: 95, accel: 90, handling: 2.80, skillName: 'EMP Lightning Zap' },
  sandstorm: { name: 'Dune Viper',      topSpeed: 92, accel: 87, handling: 3.00, skillName: 'Sand Vortex Pull + Boost' }
};

// 5 Unique Closed-Circuit Tracks with Ramps & Dynamic Obstacles
const TRACKS = {
  coconutCove: {
    name: 'Coconut Cove Beach',
    laps: 3,
    trackHalfWidth: 20,
    waypoints: [
      { x: 0, z: 220 }, { x: 240, z: 220 }, { x: 340, z: 130 }, { x: 310, z: -30 },
      { x: 180, z: -110 }, { x: 95, z: -15 }, { x: -30, z: -30 }, { x: -90, z: -195 },
      { x: -255, z: -200 }, { x: -335, z: -70 }, { x: -305, z: 115 }, { x: -190, z: 220 }
    ],
    boostPads: [
      { x: 115, z: 220, angle: 0 },
      { x: 325, z: 50, angle: -Math.PI / 2 },
      { x: -60, z: -112, angle: -Math.PI * 0.65 },
      { x: -320, z: 20, angle: Math.PI / 2 }
    ],
    jumpRamps: [
      { x: 165, z: 220, angle: 0 },
      { x: -220, z: -200, angle: Math.PI }
    ],
    itemBoxes: [
      { id: 0, x: 75, z: 211 }, { id: 1, x: 75, z: 229 },
      { id: 2, x: 318, z: 10 }, { id: 3, x: 30, z: -24 },
      { id: 4, x: -150, z: -198 }, { id: 5, z: 70, x: -318 },
      { id: 6, x: -100, z: 220 }
    ],
    obstacles: [
      // Crabs that scuttle across the road, rolling boulders, and tiki barrels!
      { id: 'obs1', type: 'crab', baseX: 210, baseZ: 220, axis: 'z', range: 13, speed: 2.2, radius: 3.4 },
      { id: 'obs2', type: 'tikiTotem', baseX: 245, baseZ: -70, axis: 'x', range: 11, speed: 1.8, radius: 3.5 },
      { id: 'obs3', type: 'crab', baseX: 35, baseZ: -22, axis: 'z', range: 13, speed: 2.6, radius: 3.4 },
      { id: 'obs4', type: 'boulder', baseX: -175, baseZ: -200, axis: 'z', range: 12, speed: 2.0, radius: 3.8 },
      { id: 'obs5', type: 'crab', baseX: -320, baseZ: 45, axis: 'x', range: 13, speed: 2.4, radius: 3.4 },
      { id: 'obs6', type: 'tikiTotem', baseX: -135, baseZ: 220, axis: 'z', range: 12, speed: 1.9, radius: 3.5 }
    ]
  },
  magmaCaldera: {
    name: 'Magma Caldera Volcano',
    laps: 3,
    trackHalfWidth: 19,
    waypoints: [
      { x: 0, z: 230 }, { x: 260, z: 210 }, { x: 350, z: 60 }, { x: 240, z: -80 },
      { x: 320, z: -210 }, { x: 110, z: -250 }, { x: 0, z: -130 }, { x: -130, z: -240 },
      { x: -310, z: -180 }, { x: -250, z: -20 }, { x: -340, z: 130 }, { x: -200, z: 230 }
    ],
    boostPads: [
      { x: 130, z: 220, angle: -0.08 },
      { x: 280, z: -145, angle: -1.1 },
      { x: -65, z: -185, angle: -2.4 },
      { x: -270, z: 180, angle: 0.7 }
    ],
    jumpRamps: [
      { x: 185, z: 216, angle: -0.08 },
      { x: -295, z: 55, angle: 1.8 }
    ],
    itemBoxes: [
      { id: 0, x: 90, z: 222 }, { id: 1, x: 305, z: 135 },
      { id: 2, x: 215, z: -230 }, { id: 3, x: -65, z: -185 },
      { id: 4, x: -280, z: -100 }, { id: 5, x: -270, z: 180 }
    ],
    obstacles: [
      { id: 'm1', type: 'boulder', baseX: 220, baseZ: 213, axis: 'z', range: 12, speed: 2.5, radius: 3.8 },
      { id: 'm2', type: 'lavaGeyser', baseX: 295, baseZ: -10, axis: 'x', range: 11, speed: 2.1, radius: 4.0 },
      { id: 'm3', type: 'boulder', baseX: 55, baseZ: -190, axis: 'x', range: 12, speed: 2.3, radius: 3.8 },
      { id: 'm4', type: 'lavaGeyser', baseX: -280, baseZ: -100, axis: 'x', range: 12, speed: 2.0, radius: 4.0 },
      { id: 'm5', type: 'tikiTotem', baseX: -260, baseZ: 190, axis: 'z', range: 11, speed: 2.4, radius: 3.5 }
    ]
  },
  neonHarbor: {
    name: 'Neon Cyber Harbor',
    laps: 3,
    trackHalfWidth: 20,
    waypoints: [
      { x: 0, z: 220 }, { x: 280, z: 220 }, { x: 280, z: 40 }, { x: 110, z: 40 },
      { x: 110, z: -110 }, { x: 290, z: -110 }, { x: 290, z: -240 }, { x: -290, z: -240 },
      { x: -290, z: -60 }, { x: -120, z: -60 }, { x: -120, z: 80 }, { x: -290, z: 80 },
      { x: -290, z: 220 }
    ],
    boostPads: [
      { x: 140, z: 220, angle: 0 },
      { x: 0, z: -240, angle: Math.PI },
      { x: -290, z: 150, angle: Math.PI / 2 },
      { x: 200, z: -110, angle: 0 }
    ],
    jumpRamps: [
      { x: 190, z: 220, angle: 0 },
      { x: -80, z: -240, angle: Math.PI }
    ],
    itemBoxes: [
      { id: 0, x: 100, z: 212 }, { id: 1, x: 100, z: 228 },
      { id: 2, x: 195, z: 40 }, { id: 3, x: 0, z: -240 },
      { id: 4, x: -205, z: -60 }, { id: 5, x: -205, z: 80 },
      { id: 6, x: -150, z: 220 }
    ],
    obstacles: [
      { id: 'n1', type: 'cyberDrone', baseX: 220, baseZ: 220, axis: 'z', range: 13, speed: 2.8, radius: 3.5 },
      { id: 'n2', type: 'cyberDrone', baseX: 110, baseZ: -35, axis: 'x', range: 13, speed: 2.6, radius: 3.5 },
      { id: 'n3', type: 'boulder', baseX: -140, baseZ: -240, axis: 'z', range: 13, speed: 2.4, radius: 3.8 },
      { id: 'n4', type: 'cyberDrone', baseX: -120, baseZ: 10, axis: 'x', range: 13, speed: 2.7, radius: 3.5 },
      { id: 'n5', type: 'tikiTotem', baseX: -190, baseZ: 220, axis: 'z', range: 12, speed: 2.2, radius: 3.5 }
    ]
  },
  glacierLagoon: {
    name: 'Glacier Ice Lagoon',
    laps: 3,
    trackHalfWidth: 21,
    waypoints: [
      { x: 0, z: 225 }, { x: 220, z: 225 }, { x: 360, z: 110 }, { x: 330, z: -90 },
      { x: 170, z: -220 }, { x: 0, z: -160 }, { x: -170, z: -230 }, { x: -340, z: -110 },
      { x: -350, z: 95 }, { x: -210, z: 225 }
    ],
    boostPads: [
      { x: 110, z: 225, angle: 0 },
      { x: 345, z: 10, angle: -Math.PI / 2 },
      { x: -85, z: -195, angle: Math.PI },
      { x: -280, z: 160, angle: 0.7 }
    ],
    jumpRamps: [
      { x: 160, z: 225, angle: 0 },
      { x: -120, z: -205, angle: Math.PI }
    ],
    itemBoxes: [
      { id: 0, x: 75, z: 217 }, { id: 1, x: 75, z: 233 },
      { id: 2, x: 250, z: -155 }, { id: 3, x: 0, z: -160 },
      { id: 4, x: -345, z: -10 }, { id: 5, x: -110, z: 225 }
    ],
    obstacles: [
      { id: 'g1', type: 'iceCrystal', baseX: 190, baseZ: 225, axis: 'z', range: 13, speed: 2.1, radius: 3.6 },
      { id: 'g2', type: 'crab', baseX: 345, baseZ: 10, axis: 'x', range: 13, speed: 2.5, radius: 3.4 },
      { id: 'g3', type: 'iceCrystal', baseX: 0, baseZ: -160, axis: 'z', range: 12, speed: 2.2, radius: 3.6 },
      { id: 'g4', type: 'boulder', baseX: -345, baseZ: -10, axis: 'x', range: 13, speed: 2.0, radius: 3.8 }
    ]
  },
  jungleTemple: {
    name: 'Tiki Jungle Ruins',
    laps: 3,
    trackHalfWidth: 19.5,
    waypoints: [
      { x: 0, z: 220 }, { x: 250, z: 220 }, { x: 320, z: 80 }, { x: 210, z: 0 },
      { x: 310, z: -130 }, { x: 160, z: -235 }, { x: -40, z: -210 }, { x: -110, z: -80 },
      { x: -260, z: -160 }, { x: -340, z: -20 }, { x: -260, z: 140 }, { x: -160, z: 220 }
    ],
    boostPads: [
      { x: 125, z: 220, angle: 0 },
      { x: 260, z: -65, angle: -1.1 },
      { x: -75, z: -145, angle: 2.1 },
      { x: -300, z: 60, angle: 1.1 }
    ],
    jumpRamps: [
      { x: 175, z: 220, angle: 0 },
      { x: 60, z: -222, angle: Math.PI }
    ],
    itemBoxes: [
      { id: 0, x: 85, z: 220 }, { id: 1, x: 285, z: 150 },
      { id: 2, x: 235, z: -182 }, { id: 3, x: -75, z: -145 },
      { id: 4, x: -300, z: -90 }, { id: 5, x: -210, z: 180 }
    ],
    obstacles: [
      { id: 'j1', type: 'tikiTotem', baseX: 205, baseZ: 220, axis: 'z', range: 13, speed: 2.3, radius: 3.5 },
      { id: 'j2', type: 'crab', baseX: 265, baseZ: 40, axis: 'x', range: 12, speed: 2.6, radius: 3.4 },
      { id: 'j3', type: 'boulder', baseX: 60, baseZ: -222, axis: 'z', range: 12, speed: 2.1, radius: 3.8 },
      { id: 'j4', type: 'tikiTotem', baseX: -300, baseZ: 60, axis: 'x', range: 13, speed: 2.2, radius: 3.5 }
    ]
  }
};

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(c) ? generateCode() : c;
}

function createRoom(hostSocket, playerName, buggyType, trackKey) {
  const code = generateCode();
  const safeTrack = TRACKS[trackKey] ? trackKey : 'coconutCove';
  const room = {
    code,
    hostId: hostSocket.id,
    trackKey: safeTrack,
    state: 'lobby',
    lapsTotal: TRACKS[safeTrack].laps,
    players: new Map(),
    hazards: [],
    projectiles: [],
    itemCooldowns: {},
    raceStartTime: 0,
    finishOrder: [],
    weatherPhase: 0,
    simTime: 0
  };

  addPlayer(room, hostSocket.id, playerName || 'HostRacer', buggyType || 'blaze', false);
  rooms.set(code, room);
  hostSocket.join(code);
  return room;
}

function addPlayer(room, id, name, buggyType, isBot = false) {
  const slot = room.players.size;
  const col = slot % 2;
  const row = Math.floor(slot / 2);
  const track = TRACKS[room.trackKey];
  const startWp = track.waypoints[0];

  room.players.set(id, {
    id,
    name: (name || 'Racer').slice(0, 15),
    buggyType: BUGGY_SPECS[buggyType] ? buggyType : 'blaze',
    isBot,
    slot,
    x: startWp.x - 16 - row * 12,
    y: 0,
    vy: 0,
    z: startWp.z - 8 + col * 16,
    angle: 0,
    steerVisual: 0,
    driftAngle: 0,
    speed: 0,
    lap: 1,
    waypointIndex: 0,
    progress: 0,
    finished: false,
    finishTime: 0,
    skillCharge: 100,
    skillActiveTimer: 0,
    spinOutTimer: 0,
    boostTimer: 0,
    shieldTimer: 0,
    shockTimer: 0,
    heldPowerup: null,
    inputs: { left: false, right: false, brake: false, drive: false, skill: false }
  });
}

function resetRaceGrid(room) {
  const track = TRACKS[room.trackKey];
  const startWp = track.waypoints[0];
  room.hazards = [];
  room.projectiles = [];
  room.itemCooldowns = {};
  room.finishOrder = [];
  room.weatherPhase = 0;
  room.simTime = 0;

  let idx = 0;
  for (const p of room.players.values()) {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    p.slot = idx;
    p.x = startWp.x - 16 - row * 12;
    p.y = 0;
    p.vy = 0;
    p.z = startWp.z - 8 + col * 16;
    p.angle = 0;
    p.steerVisual = 0;
    p.driftAngle = 0;
    p.speed = 0;
    p.lap = 1;
    p.waypointIndex = 0;
    p.progress = 0;
    p.finished = false;
    p.finishTime = 0;
    p.skillCharge = 100;
    p.skillActiveTimer = 0;
    p.spinOutTimer = 0;
    p.boostTimer = 0;
    p.shieldTimer = 0;
    p.shockTimer = 0;
    p.heldPowerup = null;
    idx++;
  }
}

function getLiveObstacles(room) {
  const track = TRACKS[room.trackKey];
  const t = room.simTime || 0;
  return (track.obstacles || []).map(o => {
    const offset = Math.sin(t * o.speed) * o.range;
    return {
      id: o.id,
      type: o.type,
      x: o.axis === 'x' ? o.baseX + offset : o.baseX,
      z: o.axis === 'z' ? o.baseZ + offset : o.baseZ,
      radius: o.radius
    };
  });
}

function serializeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    trackKey: room.trackKey,
    state: room.state,
    lapsTotal: room.lapsTotal,
    weatherPhase: Math.round(room.weatherPhase * 1000) / 1000,
    players: Array.from(room.players.values()).map(p => ({
      id: p.id,
      name: p.name,
      buggyType: p.buggyType,
      isBot: p.isBot,
      slot: p.slot,
      x: Math.round(p.x * 100) / 100,
      y: Math.round(p.y * 100) / 100,
      z: Math.round(p.z * 100) / 100,
      angle: Math.round(p.angle * 1000) / 1000,
      steerVisual: Math.round(p.steerVisual * 100) / 100,
      driftAngle: Math.round(p.driftAngle * 100) / 100,
      speed: Math.round(p.speed * 10) / 10,
      lap: p.lap,
      progress: Math.round(p.progress * 100) / 100,
      finished: p.finished,
      finishTime: p.finishTime,
      skillCharge: Math.round(p.skillCharge),
      skillActiveTimer: p.skillActiveTimer,
      spinOutTimer: p.spinOutTimer,
      boostTimer: p.boostTimer,
      shieldTimer: p.shieldTimer,
      shockTimer: p.shockTimer,
      heldPowerup: p.heldPowerup
    })),
    obstacles: getLiveObstacles(room),
    hazards: room.hazards,
    projectiles: room.projectiles,
    itemCooldowns: room.itemCooldowns
  };
}

function triggerVehicleSkill(room, p) {
  if (p.skillCharge < 100 || p.spinOutTimer > 0) return;
  p.skillCharge = 0;

  if (p.buggyType === 'blaze') {
    p.skillActiveTimer = 2.8;
    p.boostTimer = Math.max(p.boostTimer, 2.8);
    for (let i = 1; i <= 3; i++) {
      room.hazards.push({
        id: Math.random().toString(36).slice(2, 9),
        type: 'lava',
        ownerId: p.id,
        x: p.x - Math.cos(p.angle) * (8 * i),
        z: p.z - Math.sin(p.angle) * (8 * i),
        radius: 6.5,
        ttl: 14
      });
    }
  } else if (p.buggyType === 'phantom') {
    p.skillActiveTimer = 3.4;
    p.shieldTimer = Math.max(p.shieldTimer, 3.4);
    p.boostTimer = Math.max(p.boostTimer, 1.6);
    p.x += Math.cos(p.angle) * 36;
    p.z += Math.sin(p.angle) * 36;
  } else if (p.buggyType === 'crusher') {
    p.skillActiveTimer = 1.5;
    p.shieldTimer = Math.max(p.shieldTimer, 1.8);
    room.hazards.push({
      id: Math.random().toString(36).slice(2, 9),
      type: 'shockwave',
      ownerId: p.id,
      x: p.x,
      z: p.z,
      radius: 44,
      ttl: 0.75
    });
    for (const other of room.players.values()) {
      if (other.id === p.id || other.shieldTimer > 0) continue;
      if (Math.hypot(other.x - p.x, other.z - p.z) < 44) {
        other.spinOutTimer = 1.4;
        other.vy = 12;
        other.speed *= 0.35;
      }
    }
  } else if (p.buggyType === 'tide') {
    p.skillActiveTimer = 3.0;
    p.boostTimer = Math.max(p.boostTimer, 3.0);
    room.hazards.push({
      id: Math.random().toString(36).slice(2, 9),
      type: 'oil',
      ownerId: p.id,
      x: p.x - Math.cos(p.angle) * 10,
      z: p.z - Math.sin(p.angle) * 10,
      radius: 10,
      ttl: 15
    });
  } else if (p.buggyType === 'volt') {
    p.skillActiveTimer = 1.4;
    p.boostTimer = Math.max(p.boostTimer, 1.5);
    let leaderAhead = null;
    let bestProg = p.progress;
    for (const other of room.players.values()) {
      if (other.id === p.id || other.finished || other.shieldTimer > 0) continue;
      if (other.progress > bestProg) {
        bestProg = other.progress;
        leaderAhead = other;
      }
    }
    if (leaderAhead) {
      leaderAhead.shockTimer = 2.2;
      leaderAhead.spinOutTimer = 1.1;
      leaderAhead.vy = 10;
      leaderAhead.speed *= 0.3;
    }
  } else if (p.buggyType === 'sandstorm') {
    p.skillActiveTimer = 2.4;
    p.boostTimer = Math.max(p.boostTimer, 2.4);
    for (const other of room.players.values()) {
      if (other.id === p.id || other.shieldTimer > 0) continue;
      const d = Math.hypot(other.x - p.x, other.z - p.z);
      if (d < 36) {
        other.x -= Math.cos(other.angle) * 14;
        other.z -= Math.sin(other.angle) * 14;
        other.speed *= 0.45;
      }
    }
  }
}

function triggerTrackPowerup(room, p) {
  if (!p.heldPowerup) return;
  const item = p.heldPowerup;
  p.heldPowerup = null;

  if (item === 'turbo') {
    p.boostTimer = Math.max(p.boostTimer, 2.3);
  } else if (item === 'shield') {
    p.shieldTimer = Math.max(p.shieldTimer, 5.2);
  } else if (item === 'coconut') {
    room.projectiles.push({
      id: Math.random().toString(36).slice(2, 9),
      ownerId: p.id,
      x: p.x + Math.cos(p.angle) * 7,
      z: p.z + Math.sin(p.angle) * 7,
      angle: p.angle,
      speed: 148,
      ttl: 3.2
    });
  } else if (item === 'oil') {
    room.hazards.push({
      id: Math.random().toString(36).slice(2, 9),
      type: 'oil',
      ownerId: p.id,
      x: p.x - Math.cos(p.angle) * 9,
      z: p.z - Math.sin(p.angle) * 9,
      radius: 8.5,
      ttl: 14
    });
  }
}

function distToSegment(px, pz, x1, z1, x2, z2) {
  const l2 = (x2 - x1) ** 2 + (z2 - z1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, pz - z1);
  let t = ((px - x1) * (x2 - x1) + (pz - z1) * (z2 - z1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), pz - (z1 + t * (z2 - z1)));
}

function getMinTrackDistance(waypoints, x, z) {
  let minD = Infinity;
  for (let i = 0; i < waypoints.length; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const d = distToSegment(x, z, a.x, a.z, b.x, b.z);
    if (d < minD) minD = d;
  }
  return minD;
}

function stepRoomSimulation(room, dt) {
  if (room.state !== 'racing') return;

  room.simTime += dt;
  room.weatherPhase = (room.weatherPhase + dt * 0.022) % 1;

  const track = TRACKS[room.trackKey];
  const waypoints = track.waypoints;
  const liveObstacles = getLiveObstacles(room);

  for (const key of Object.keys(room.itemCooldowns)) {
    room.itemCooldowns[key] -= dt;
    if (room.itemCooldowns[key] <= 0) delete room.itemCooldowns[key];
  }

  room.hazards = room.hazards.filter(h => {
    h.ttl -= dt;
    return h.ttl > 0;
  });

  room.projectiles = room.projectiles.filter(proj => {
    proj.ttl -= dt;
    let bestTarget = null;
    let bestDist = 90;
    for (const p of room.players.values()) {
      if (p.id === proj.ownerId || p.finished) continue;
      const d = Math.hypot(p.x - proj.x, p.z - proj.z);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = p;
      }
    }
    if (bestTarget) {
      const targetAngle = Math.atan2(bestTarget.z - proj.z, bestTarget.x - proj.x);
      let diff = targetAngle - proj.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      proj.angle += Math.sign(diff) * Math.min(Math.abs(diff), 3.0 * dt);
    }

    proj.x += Math.cos(proj.angle) * proj.speed * dt;
    proj.z += Math.sin(proj.angle) * proj.speed * dt;

    for (const p of room.players.values()) {
      if (p.id === proj.ownerId) continue;
      if (Math.hypot(p.x - proj.x, p.z - proj.z) < 6.8) {
        if (p.shieldTimer <= 0) {
          p.spinOutTimer = 1.25;
          p.vy = 11;
          p.speed *= 0.3;
        }
        return false;
      }
    }
    return proj.ttl > 0;
  });

  for (const p of room.players.values()) {
    const spec = BUGGY_SPECS[p.buggyType] || BUGGY_SPECS.blaze;

    if (p.finished) {
      p.speed *= 0.96;
      p.x += Math.cos(p.angle) * p.speed * dt;
      p.z += Math.sin(p.angle) * p.speed * dt;
      continue;
    }

    if (p.isBot) {
      const targetWp = waypoints[(p.waypointIndex + 1) % waypoints.length];
      const desiredAngle = Math.atan2(targetWp.z - p.z, targetWp.x - p.x);
      let diff = desiredAngle - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      p.inputs.drive = true;
      p.inputs.brake = Math.abs(diff) > 1.25 && p.speed > 55;
      p.inputs.left = diff < -0.08;
      p.inputs.right = diff > 0.08;
      p.inputs.skill = p.skillCharge >= 100 && Math.random() < 0.025;
      if (p.heldPowerup && Math.random() < 0.03) triggerTrackPowerup(room, p);
    }

    if (p.skillActiveTimer > 0) p.skillActiveTimer = Math.max(0, p.skillActiveTimer - dt);
    if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - dt);
    if (p.shieldTimer > 0) p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    if (p.shockTimer > 0) p.shockTimer = Math.max(0, p.shockTimer - dt);
    if (p.spinOutTimer > 0) {
      p.spinOutTimer = Math.max(0, p.spinOutTimer - dt);
      p.angle += 9.5 * dt;
    }

    // Jump & Gravity Physics
    if (p.y > 0 || p.vy !== 0) {
      p.y += p.vy * dt;
      p.vy -= 36 * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
      }
    }

    const chargeRate = Math.abs(p.speed) > 25 ? 10.0 : 4.5;
    p.skillCharge = Math.min(100, p.skillCharge + chargeRate * dt);

    if (p.inputs.skill) {
      if (p.skillCharge >= 100) {
        triggerVehicleSkill(room, p);
      } else if (p.heldPowerup) {
        triggerTrackPowerup(room, p);
      }
      p.inputs.skill = false;
    }

    const distFromCenter = getMinTrackDistance(waypoints, p.x, p.z);
    const offRoad = distFromCenter > track.trackHalfWidth && p.boostTimer <= 0 && p.skillActiveTimer <= 0 && p.y === 0;

    const shockPenalty = p.shockTimer > 0 ? 0.6 : 1.0;
    const maxSpeed = (p.boostTimer > 0 ? spec.topSpeed * 1.42 : spec.topSpeed) * (offRoad ? 0.64 : 1.0) * shockPenalty;
    const accel = (p.boostTimer > 0 ? spec.accel * 1.65 : spec.accel) * shockPenalty;
    const brakeForce = 108;

    const targetSteer = (p.inputs.left ? 1 : 0) - (p.inputs.right ? 1 : 0);
    p.steerVisual += (targetSteer - p.steerVisual) * Math.min(1, 12 * dt);

    // Arcade drift slip angle when turning hard at high speed
    const targetDrift = (Math.abs(p.speed) > 45 && p.spinOutTimer <= 0) ? targetSteer * 0.24 : 0;
    p.driftAngle += (targetDrift - p.driftAngle) * Math.min(1, 8 * dt);

    if (p.spinOutTimer <= 0) {
      const turnFactor = Math.min(1, Math.abs(p.speed) / 26);
      const reverseSign = p.speed >= -1 ? 1 : -1;
      const turnRate = (p.buggyType === 'tide' && p.skillActiveTimer > 0) ? spec.handling * 1.25 : spec.handling;

      if (p.inputs.left) p.angle -= turnRate * turnFactor * reverseSign * dt;
      if (p.inputs.right) p.angle += turnRate * turnFactor * reverseSign * dt;

      if (p.inputs.drive) {
        p.speed += accel * dt;
      } else if (p.inputs.brake) {
        if (p.speed > 3) {
          p.speed -= brakeForce * dt;
        } else {
          p.speed -= 45 * dt;
        }
      } else {
        p.speed *= Math.pow(0.32, dt);
        if (Math.abs(p.speed) < 0.8) p.speed = 0;
      }
    }

    p.speed = Math.max(-32, Math.min(maxSpeed, p.speed));
    p.x += Math.cos(p.angle) * p.speed * dt;
    p.z += Math.sin(p.angle) * p.speed * dt;

    p.x = Math.max(-420, Math.min(420, p.x));
    p.z = Math.max(-300, Math.min(300, p.z));

    // Jump Ramps
    for (const ramp of (track.jumpRamps || [])) {
      if (p.y === 0 && p.speed > 35 && Math.hypot(p.x - ramp.x, p.z - ramp.z) < 8.5) {
        p.vy = 16.5;
        p.boostTimer = Math.max(p.boostTimer, 1.1);
        p.skillCharge = Math.min(100, p.skillCharge + 12);
      }
    }

    // Moving Track Obstacles (Crabs, Boulders, Totems, Drones)
    for (const obs of liveObstacles) {
      if (p.y < 3.0 && Math.hypot(p.x - obs.x, p.z - obs.z) < obs.radius + 2.4) {
        if (p.shieldTimer <= 0 && p.spinOutTimer <= 0) {
          p.spinOutTimer = 1.1;
          p.vy = 10.5;
          p.speed *= 0.35;
        }
      }
    }

    // Boost Pads
    for (const pad of track.boostPads) {
      if (Math.hypot(p.x - pad.x, p.z - pad.z) < 9.5) {
        p.boostTimer = Math.max(p.boostTimer, 1.4);
        p.skillCharge = Math.min(100, p.skillCharge + 10);
      }
    }

    // Mystery Tiki Orbs
    for (const box of track.itemBoxes) {
      if (room.itemCooldowns[box.id]) continue;
      if (Math.hypot(p.x - box.x, p.z - box.z) < 7.8) {
        room.itemCooldowns[box.id] = 4.0;
        p.skillCharge = Math.min(100, p.skillCharge + 15);
        if (!p.heldPowerup) {
          const pool = ['turbo', 'shield', 'coconut', 'oil'];
          p.heldPowerup = pool[Math.floor(Math.random() * pool.length)];
        }
      }
    }

    // Player-dropped Hazards
    for (const h of room.hazards) {
      if (h.ownerId === p.id || h.type === 'shockwave') continue;
      if (p.y < 2.5 && Math.hypot(p.x - h.x, p.z - h.z) < h.radius + 2.8) {
        if (p.shieldTimer <= 0 && p.spinOutTimer <= 0) {
          p.spinOutTimer = 1.15;
          p.speed *= 0.35;
        }
      }
    }

    // Waypoint & Lap Tracking
    const nextWpIdx = (p.waypointIndex + 1) % waypoints.length;
    const nextWp = waypoints[nextWpIdx];
    const distToNext = Math.hypot(nextWp.x - p.x, nextWp.z - p.z);
    if (distToNext < 36) {
      if (p.waypointIndex === waypoints.length - 1 && nextWpIdx === 0) {
        p.lap += 1;
        if (p.lap > room.lapsTotal) {
          p.finished = true;
          p.finishTime = Math.round((Date.now() - room.raceStartTime) / 10) / 100;
          room.finishOrder.push({ id: p.id, name: p.name, finishTime: p.finishTime });
        }
      }
      p.waypointIndex = nextWpIdx;
    }

    const wpFraction = Math.max(0, 1 - distToNext / 140);
    p.progress = (p.lap - 1) * waypoints.length + p.waypointIndex + wpFraction;
  }

  // Elastic Buggy Collisions
  const arr = Array.from(room.players.values());
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const a = arr[i];
      const b = arr[j];
      if ((a.buggyType === 'phantom' && a.skillActiveTimer > 0) ||
          (b.buggyType === 'phantom' && b.skillActiveTimer > 0)) continue;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = 7.4;
      if (dist > 0 && dist < minDist) {
        const overlap = (minDist - dist) / 2;
        const nx = dx / dist;
        const nz = dz / dist;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;
      }
    }
  }

  const humans = arr.filter(p => !p.isBot);
  if (humans.length > 0 && humans.every(p => p.finished)) {
    room.state = 'finished';
  }
}

io.on('connection', (socket) => {
  let currentRoomCode = null;

  socket.on('createRoom', ({ name, buggyType, trackKey }, cb) => {
    const room = createRoom(socket, name, buggyType, trackKey);
    currentRoomCode = room.code;
    cb({
      ok: true,
      room: serializeRoom(room),
      track: TRACKS[room.trackKey]
    });
  });

  socket.on('joinRoom', ({ code, name, buggyType }, cb) => {
    const clean = (code || '').trim().toUpperCase();
    const room = rooms.get(clean);
    if (!room) return cb({ ok: false, error: `Room "${clean}" not found.` });
    if (room.players.size >= 8) return cb({ ok: false, error: 'Room is full (Max 8 players).' });
    if (room.state !== 'lobby') return cb({ ok: false, error: 'Race already started.' });

    addPlayer(room, socket.id, name || `Racer ${room.players.size + 1}`, buggyType || 'tide', false);
    socket.join(clean);
    currentRoomCode = clean;

    io.to(clean).emit('roomUpdated', serializeRoom(room));
    cb({
      ok: true,
      room: serializeRoom(room),
      track: TRACKS[room.trackKey]
    });
  });

  socket.on('addBot', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== socket.id || room.state !== 'lobby') return;
    if (room.players.size >= 8) return;

    const botNames = ['Kai Tiki', 'Mako', 'Coco', 'Riptide', 'Sunny', 'Magma', 'Zuma'];
    const classes = Object.keys(BUGGY_SPECS);
    const botId = 'bot_' + Math.random().toString(36).slice(2, 8);
    const name = botNames[room.players.size % botNames.length] + ' (AI)';
    const cls = classes[room.players.size % classes.length];

    addPlayer(room, botId, name, cls, true);
    io.to(room.code).emit('roomUpdated', serializeRoom(room));
  });

  socket.on('startRace', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== socket.id) return;
    resetRaceGrid(room);
    room.state = 'countdown';
    io.to(room.code).emit('raceCountdown', {
      room: serializeRoom(room),
      track: TRACKS[room.trackKey]
    });

    setTimeout(() => {
      if (!rooms.has(room.code)) return;
      room.state = 'racing';
      room.raceStartTime = Date.now();
      io.to(room.code).emit('raceStarted', serializeRoom(room));
    }, 3200);
  });

  socket.on('returnToLobby', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== socket.id) return;
    room.state = 'lobby';
    resetRaceGrid(room);
    io.to(room.code).emit('roomUpdated', serializeRoom(room));
  });

  socket.on('playerInput', (inputs) => {
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const p = room.players.get(socket.id);
    if (!p || p.isBot) return;
    p.inputs.left = !!inputs.left;
    p.inputs.right = !!inputs.right;
    p.inputs.brake = !!inputs.brake;
    p.inputs.drive = !!inputs.drive;
    if (inputs.skill) p.inputs.skill = true;
  });

  socket.on('disconnect', () => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;

    room.players.delete(socket.id);
    const remainingHumans = Array.from(room.players.values()).filter(p => !p.isBot);
    if (remainingHumans.length === 0) {
      rooms.delete(currentRoomCode);
    } else {
      if (room.hostId === socket.id) room.hostId = remainingHumans[0].id;
      io.to(currentRoomCode).emit('roomUpdated', serializeRoom(room));
    }
  });
});

const TICK_RATE = 30;
setInterval(() => {
  const dt = 1 / TICK_RATE;
  for (const room of rooms.values()) {
    if (room.state === 'racing') {
      stepRoomSimulation(room, dt);
      io.to(room.code).emit('gameState', serializeRoom(room));
    }
  }
}, 1000 / TICK_RATE);

const PORT = process.env.PORT || 10000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Tiki Turbo 4D v2.0 Render Server listening on 0.0.0.0:${PORT}`);
});
