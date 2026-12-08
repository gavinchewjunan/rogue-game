import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-cpKRZ9CB.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var BEST_KEY = "rogue-best-floor";
function idx(x, y) {
	return y * 56 + x;
}
function inBounds(x, y) {
	return x > 0 && y > 0 && x < 55 && y < 35;
}
function tileAt(g, x, y) {
	if (x < 0 || y < 0 || x >= 56 || y >= 36) return 0;
	return g.tiles[idx(x, y)];
}
function player(g) {
	return g.actors.find((a) => a.id === g.playerId);
}
function loadBest() {
	try {
		return Number(localStorage.getItem(BEST_KEY) || "0") || 0;
	} catch {
		return 0;
	}
}
function saveBest(n) {
	try {
		localStorage.setItem(BEST_KEY, String(n));
	} catch {}
}
function carveRoom(tiles, r) {
	for (let y = r.y + 1; y < r.y + r.h - 1; y++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) tiles[idx(x, y)] = 1;
}
function overlaps(a, b) {
	return a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;
}
function center(r) {
	return {
		x: r.x + Math.floor(r.w / 2),
		y: r.y + Math.floor(r.h / 2)
	};
}
function tunnel(tiles, x1, y1, x2, y2) {
	let x = x1;
	let y = y1;
	tiles[idx(x, y)] = tiles[idx(x, y)] === 2 ? 2 : 1;
	const horizFirst = Math.random() < .5;
	const step = (ax, ay) => {
		while (x !== ax) {
			x += Math.sign(ax - x);
			if (tiles[idx(x, y)] !== 2) tiles[idx(x, y)] = 1;
		}
		while (y !== ay) {
			y += Math.sign(ay - y);
			if (tiles[idx(x, y)] !== 2) tiles[idx(x, y)] = 1;
		}
	};
	if (horizFirst) step(x2, y1);
	step(x2, y2);
}
function los(tiles, x0, y0, x1, y1) {
	let x = x0;
	let y = y0;
	const dx = Math.abs(x1 - x0);
	const dy = Math.abs(y1 - y0);
	const sx = x0 < x1 ? 1 : -1;
	const sy = y0 < y1 ? 1 : -1;
	let err = dx - dy;
	while (!(x === x1 && y === y1)) {
		const e2 = 2 * err;
		if (e2 > -dy) {
			err -= dy;
			x += sx;
		}
		if (e2 < dx) {
			err += dx;
			y += sy;
		}
		if (x === x1 && y === y1) return true;
		if (tiles[idx(x, y)] === 0) return false;
	}
	return true;
}
function computeVisible(tiles, px, py, radius = 8) {
	const vis = new Array(2016).fill(false);
	const r2 = radius * radius;
	for (let y = py - radius; y <= py + radius; y++) for (let x = px - radius; x <= px + radius; x++) {
		if (!inBounds(x, y) && !(x === px && y === py)) continue;
		if (x < 0 || y < 0 || x >= 56 || y >= 36) continue;
		const dx = x - px;
		const dy = y - py;
		if (dx * dx + dy * dy > r2) continue;
		if (los(tiles, px, py, x, y)) vis[idx(x, y)] = true;
	}
	vis[idx(px, py)] = true;
	return vis;
}
var TEMPLATES = {
	rat: {
		kind: "rat",
		name: "cave rat",
		hp: 6,
		maxHp: 6,
		atk: 3,
		def: 0
	},
	goblin: {
		kind: "goblin",
		name: "goblin",
		hp: 12,
		maxHp: 12,
		atk: 4,
		def: 1
	},
	orc: {
		kind: "orc",
		name: "orc",
		hp: 18,
		maxHp: 18,
		atk: 6,
		def: 2
	},
	wraith: {
		kind: "wraith",
		name: "wraith",
		hp: 14,
		maxHp: 14,
		atk: 7,
		def: 1
	}
};
function rollKind(floor) {
	const r = Math.random();
	if (floor >= 4 && r < .18) return "wraith";
	if (floor >= 2 && r < .4) return "orc";
	if (r < .62) return "goblin";
	return "rat";
}
function pushMsg(g, text) {
	g.messages = [text, ...g.messages].slice(0, 6);
}
function actorAt(g, x, y) {
	return g.actors.find((a) => a.alive && a.x === x && a.y === y && a.kind !== "potion");
}
function refreshFov(g) {
	const p = player(g);
	g.visible = computeVisible(g.tiles, p.x, p.y);
	for (let i = 0; i < g.visible.length; i++) if (g.visible[i]) g.explored[i] = true;
}
function spawnFloor(prev, floor, nextId) {
	const tiles = new Array(2016).fill(0);
	const rooms = [];
	const attempts = 28;
	for (let i = 0; i < attempts && rooms.length < 14; i++) {
		const w = 6 + Math.floor(Math.random() * 6);
		const h = 5 + Math.floor(Math.random() * 4);
		const room = {
			x: 1 + Math.floor(Math.random() * (56 - w - 2)),
			y: 1 + Math.floor(Math.random() * (36 - h - 2)),
			w,
			h
		};
		if (rooms.some((o) => overlaps(room, o))) continue;
		carveRoom(tiles, room);
		if (rooms.length) {
			const a = center(rooms[rooms.length - 1]);
			const b = center(room);
			tunnel(tiles, a.x, a.y, b.x, b.y);
		}
		rooms.push(room);
	}
	if (!rooms.length) {
		carveRoom(tiles, {
			x: 4,
			y: 4,
			w: 12,
			h: 8
		});
		rooms.push({
			x: 4,
			y: 4,
			w: 12,
			h: 8
		});
	}
	const start = center(rooms[0]);
	const end = center(rooms[rooms.length - 1]);
	tiles[idx(end.x, end.y)] = 2;
	let id = nextId;
	const hero = prev ? {
		...prev,
		x: start.x,
		y: start.y,
		alive: true
	} : {
		id: id++,
		kind: "player",
		name: "you",
		x: start.x,
		y: start.y,
		hp: 30,
		maxHp: 30,
		atk: 5,
		def: 1,
		xp: 0,
		alive: true
	};
	const actors = [hero];
	const enemyCount = 4 + floor * 2;
	for (let n = 0; n < enemyCount; n++) {
		const room = rooms[1 + Math.floor(Math.random() * Math.max(1, rooms.length - 1))] ?? rooms[0];
		const x = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
		const y = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
		if (tiles[idx(x, y)] === 0) continue;
		if (actors.some((a) => a.x === x && a.y === y)) continue;
		const kind = rollKind(floor);
		const t = TEMPLATES[kind];
		const scale = 1 + (floor - 1) * .12;
		actors.push({
			id: id++,
			kind,
			name: t.name,
			x,
			y,
			hp: Math.round(t.hp * scale),
			maxHp: Math.round(t.maxHp * scale),
			atk: t.atk + Math.floor((floor - 1) / 2),
			def: t.def,
			xp: 0,
			alive: true
		});
	}
	const potions = 1 + Math.floor(Math.random() * 2);
	for (let n = 0; n < potions; n++) {
		const room = rooms[Math.floor(Math.random() * rooms.length)];
		const x = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
		const y = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
		if (tiles[idx(x, y)] !== 1) continue;
		if (actors.some((a) => a.alive && a.x === x && a.y === y)) continue;
		actors.push({
			id: id++,
			kind: "potion",
			name: "vial",
			x,
			y,
			hp: 1,
			maxHp: 1,
			atk: 0,
			def: 0,
			xp: 0,
			alive: true
		});
	}
	const g = {
		floor,
		tiles,
		visible: [],
		explored: new Array(2016).fill(false),
		actors,
		playerId: hero.id,
		messages: [`You descend to floor ${floor}.`],
		turn: 0,
		over: false,
		wonNote: "",
		shake: 0,
		score: (floor - 1) * 100 + hero.xp,
		best: loadBest(),
		nextId: id
	};
	refreshFov(g);
	return g;
}
function newGame() {
	return spawnFloor(null, 1, 1);
}
function gainXp(g, amount) {
	const p = player(g);
	p.xp += amount;
	g.score = (g.floor - 1) * 100 + p.xp;
	if (1 + Math.floor(p.xp / 20) > 1 + Math.floor((p.xp - amount) / 20)) {
		p.maxHp += 4;
		p.hp = Math.min(p.maxHp, p.hp + 4);
		p.atk += 1;
		pushMsg(g, `You feel stronger. Attack ${p.atk}, life ${p.maxHp}.`);
	}
}
function strike(g, attacker, target) {
	const roll = 1 + Math.floor(Math.random() * 4);
	const dmg = Math.max(1, attacker.atk + roll - target.def - 1);
	target.hp -= dmg;
	g.shake = attacker.kind === "player" || target.kind === "player" ? 1 : g.shake;
	if (target.hp <= 0) {
		target.hp = 0;
		target.alive = false;
		if (target.kind === "player") {
			g.over = true;
			const best = Math.max(g.best, g.floor);
			g.best = best;
			saveBest(best);
			pushMsg(g, `The ${attacker.name} strikes for ${dmg}. You fall on floor ${g.floor}.`);
		} else {
			const xp = target.kind === "rat" ? 3 : target.kind === "goblin" ? 6 : target.kind === "orc" ? 10 : 12;
			pushMsg(g, `You cut down the ${target.name} for ${dmg}.`);
			gainXp(g, xp);
			if (Math.random() < .22) {
				g.actors.push({
					id: g.nextId++,
					kind: "potion",
					name: "vial",
					x: target.x,
					y: target.y,
					hp: 1,
					maxHp: 1,
					atk: 0,
					def: 0,
					xp: 0,
					alive: true
				});
				pushMsg(g, "A cracked vial clinks on the stone.");
			}
		}
	} else if (attacker.kind === "player") pushMsg(g, `You hit the ${target.name} for ${dmg}.`);
	else if (target.kind === "player") pushMsg(g, `The ${attacker.name} hits you for ${dmg}.`);
}
function tryMove(g, a, dx, dy) {
	const nx = a.x + dx;
	const ny = a.y + dy;
	if (!inBounds(nx, ny) || tileAt(g, nx, ny) === 0) {
		if (a.kind === "player") pushMsg(g, "Solid stone.");
		return false;
	}
	const blocker = actorAt(g, nx, ny);
	if (blocker && blocker.id !== a.id) {
		if (a.kind === "player" || blocker.kind === "player") strike(g, a, blocker);
		return true;
	}
	a.x = nx;
	a.y = ny;
	if (a.kind === "player") {
		const vial = g.actors.find((o) => o.alive && o.kind === "potion" && o.x === nx && o.y === ny);
		if (vial) {
			vial.alive = false;
			const heal = 8 + Math.floor(Math.random() * 5);
			a.hp = Math.min(a.maxHp, a.hp + heal);
			pushMsg(g, `You drink a bitter vial and mend ${heal}.`);
		}
	}
	return true;
}
function enemyAct(g, e) {
	if (!e.alive || g.over) return;
	const p = player(g);
	const dx = Math.sign(p.x - e.x);
	const dy = Math.sign(p.y - e.y);
	const dist = Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y));
	if (dist <= 8 && g.visible[idx(e.x, e.y)]) {
		if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) === 1 || Math.abs(dx) === 1 && Math.abs(dy) === 1 && dist === 1) {
			strike(g, e, p);
			return;
		}
		const opts = [];
		if (dx) opts.push([dx, 0]);
		if (dy) opts.push([0, dy]);
		opts.sort((a, b) => {
			return Math.abs(p.x - (e.x + a[0])) + Math.abs(p.y - (e.y + a[1])) - (Math.abs(p.x - (e.x + b[0])) + Math.abs(p.y - (e.y + b[1])));
		});
		for (const [mx, my] of opts) {
			const nx = e.x + mx;
			const ny = e.y + my;
			if (tileAt(g, nx, ny) === 0) continue;
			if (actorAt(g, nx, ny)) continue;
			e.x = nx;
			e.y = ny;
			return;
		}
	} else if (Math.random() < .35) {
		const dirs = [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		];
		const [mx, my] = dirs[Math.floor(Math.random() * dirs.length)];
		const nx = e.x + mx;
		const ny = e.y + my;
		if (tileAt(g, nx, ny) !== 0 && !actorAt(g, nx, ny)) {
			e.x = nx;
			e.y = ny;
		}
	}
}
function clone(g) {
	return {
		...g,
		tiles: g.tiles,
		visible: g.visible.slice(),
		explored: g.explored.slice(),
		actors: g.actors.map((a) => ({ ...a })),
		messages: g.messages.slice()
	};
}
function step(g, dx, dy, descend) {
	if (g.over) return g;
	const next = clone(g);
	const p = player(next);
	if (descend) {
		if (tileAt(next, p.x, p.y) !== 2) {
			pushMsg(next, "There are no stairs here.");
			return next;
		}
		const kept = { ...p };
		const deeper = spawnFloor(kept, next.floor + 1, next.nextId);
		deeper.best = Math.max(next.best, deeper.floor);
		if (deeper.floor > next.best) saveBest(deeper.floor);
		deeper.score = next.floor * 100 + kept.xp;
		return deeper;
	}
	if (dx === 0 && dy === 0) pushMsg(next, "You wait. The dark breathes.");
	else tryMove(next, p, dx, dy);
	if (!next.over) {
		for (const e of next.actors) if (e.alive && e.kind !== "player" && e.kind !== "potion") enemyAct(next, e);
	}
	next.turn += 1;
	next.shake = next.shake;
	refreshFov(next);
	next.score = (next.floor - 1) * 100 + player(next).xp;
	if (next.floor > next.best) {
		next.best = next.floor;
		saveBest(next.best);
	}
	return next;
}
function tileIndex(x, y) {
	return idx(x, y);
}
var INK = "#120e0b";
var STONE = "#2c241c";
var FLOOR_LIT = "#6b5844";
var FLOOR_DIM = "#2a231c";
var WALL_LIT = "#3d342b";
var WALL_DIM = "#1a1512";
var EMBER = "#e07a3d";
var PARCHMENT = "#e7d7b8";
var COLORS = {
	player: PARCHMENT,
	rat: "#8d8378",
	goblin: "#7d9a62",
	orc: "#c4513a",
	wraith: "#9aa7c2",
	potion: EMBER
};
function drawGlyph(ctx, kind, cx, cy, s) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = COLORS[kind];
	ctx.strokeStyle = COLORS[kind];
	ctx.lineWidth = Math.max(1.5, s * .08);
	ctx.lineCap = "round";
	const r = s * .28;
	if (kind === "player") {
		ctx.beginPath();
		ctx.arc(0, -s * .06, r * .72, Math.PI, 0);
		ctx.lineTo(r * .85, r * 1.1);
		ctx.lineTo(-r * .85, r * 1.1);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = EMBER;
		ctx.beginPath();
		ctx.arc(-r * .22, -s * .04, r * .12, 0, Math.PI * 2);
		ctx.arc(r * .22, -s * .04, r * .12, 0, Math.PI * 2);
		ctx.fill();
	} else if (kind === "potion") {
		ctx.fillStyle = EMBER;
		ctx.fillRect(-r * .28, -r * .2, r * .56, r * .95);
		ctx.fillRect(-r * .16, -r * .55, r * .32, r * .35);
		ctx.globalAlpha = .85;
		ctx.fillStyle = PARCHMENT;
		ctx.fillRect(-r * .12, r * .05, r * .24, r * .35);
	} else if (kind === "wraith") {
		ctx.globalAlpha = .9;
		ctx.beginPath();
		ctx.arc(0, -r * .15, r * .7, Math.PI, 0);
		ctx.lineTo(r * .7, r);
		ctx.lineTo(r * .3, r * .55);
		ctx.lineTo(0, r);
		ctx.lineTo(-r * .3, r * .55);
		ctx.lineTo(-r * .7, r);
		ctx.closePath();
		ctx.fill();
	} else {
		ctx.beginPath();
		ctx.ellipse(0, r * .15, r * .85, r * .62, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(0, -r * .45, r * .48, 0, Math.PI * 2);
		ctx.fill();
		if (kind === "orc") {
			ctx.beginPath();
			ctx.moveTo(-r * .2, -r * .9);
			ctx.lineTo(0, -r * .45);
			ctx.lineTo(r * .2, -r * .9);
			ctx.stroke();
		}
	}
	ctx.restore();
}
function paint(canvas, g, shake) {
	const parent = canvas.parentElement;
	if (!parent) return;
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const w = parent.clientWidth;
	const h = parent.clientHeight;
	canvas.width = Math.floor(w * dpr);
	canvas.height = Math.floor(h * dpr);
	canvas.style.width = `${w}px`;
	canvas.style.height = `${h}px`;
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.fillStyle = INK;
	ctx.fillRect(0, 0, w, h);
	const p = g.actors.find((a) => a.id === g.playerId);
	const tile = Math.max(16, Math.min(36, Math.floor(Math.min(w / 16, h / 11))));
	Math.ceil(w / tile);
	Math.ceil(h / tile);
	const ox = Math.floor(w / 2 - p.x * tile - tile / 2 + (shake ? (Math.random() - .5) * 6 : 0));
	const oy = Math.floor(h / 2 - p.y * tile - tile / 2 + (shake ? (Math.random() - .5) * 6 : 0));
	for (let y = 0; y < 36; y++) for (let x = 0; x < 56; x++) {
		const sx = ox + x * tile;
		const sy = oy + y * tile;
		if (sx > w || sy > h || sx + tile < 0 || sy + tile < 0) continue;
		const i = tileIndex(x, y);
		if (!g.explored[i]) continue;
		const vis = g.visible[i];
		const t = g.tiles[i];
		if (t === 0) {
			ctx.fillStyle = vis ? WALL_LIT : WALL_DIM;
			ctx.fillRect(sx, sy, tile, tile);
			if (vis) {
				ctx.fillStyle = "rgba(231,215,184,0.06)";
				ctx.fillRect(sx, sy, tile, 2);
			}
		} else {
			ctx.fillStyle = vis ? FLOOR_LIT : FLOOR_DIM;
			ctx.fillRect(sx + 1, sy + 1, tile - 2, tile - 2);
			if (t === 2 && vis) {
				ctx.strokeStyle = EMBER;
				ctx.lineWidth = 2;
				ctx.strokeRect(sx + tile * .28, sy + tile * .22, tile * .44, tile * .5);
				ctx.beginPath();
				ctx.moveTo(sx + tile * .5, sy + tile * .32);
				ctx.lineTo(sx + tile * .5, sy + tile * .62);
				ctx.stroke();
			} else if (t === 2) {
				ctx.fillStyle = STONE;
				ctx.fillRect(sx + tile * .3, sy + tile * .25, tile * .4, tile * .45);
			}
		}
	}
	const drawables = g.actors.filter((a) => a.alive && g.visible[tileIndex(a.x, a.y)]);
	drawables.sort((a, b) => (a.kind === "potion" ? -1 : 0) - (b.kind === "potion" ? -1 : 0));
	for (const a of drawables) drawGlyph(ctx, a.kind, ox + a.x * tile + tile / 2, oy + a.y * tile + tile / 2, tile);
	canvas.dataset.tile = String(tile);
	canvas.dataset.ox = String(ox);
	canvas.dataset.oy = String(oy);
}
function blip(freq) {
	const Ctx = window.AudioContext || window.webkitAudioContext;
	if (!Ctx) return;
	if (!audio) audio = new Ctx();
	if (audio.state === "suspended") audio.resume();
	const o = audio.createOscillator();
	const gain = audio.createGain();
	o.type = "square";
	o.frequency.value = freq;
	gain.gain.value = .03;
	o.connect(gain);
	gain.connect(audio.destination);
	o.start();
	gain.gain.exponentialRampToValueAtTime(1e-4, audio.currentTime + .08);
	o.stop(audio.currentTime + .09);
}
var audio = null;
var DIRS = {
	ArrowUp: [
		0,
		-1,
		false
	],
	ArrowDown: [
		0,
		1,
		false
	],
	ArrowLeft: [
		-1,
		0,
		false
	],
	ArrowRight: [
		1,
		0,
		false
	],
	w: [
		0,
		-1,
		false
	],
	s: [
		0,
		1,
		false
	],
	a: [
		-1,
		0,
		false
	],
	d: [
		1,
		0,
		false
	],
	k: [
		0,
		-1,
		false
	],
	j: [
		0,
		1,
		false
	],
	h: [
		-1,
		0,
		false
	],
	l: [
		1,
		0,
		false
	],
	y: [
		-1,
		-1,
		false
	],
	u: [
		1,
		-1,
		false
	],
	b: [
		-1,
		1,
		false
	],
	n: [
		1,
		1,
		false
	],
	".": [
		0,
		0,
		false
	],
	">": [
		0,
		0,
		true
	]
};
function RogueGame() {
	const [game, setGame] = (0, import_react.useState)(null);
	const [started, setStarted] = (0, import_react.useState)(false);
	const wrapRef = (0, import_react.useRef)(null);
	const canvasRef = (0, import_react.useRef)(null);
	const gameRef = (0, import_react.useRef)(null);
	gameRef.current = game;
	const redraw = (0, import_react.useCallback)(() => {
		const c = canvasRef.current;
		const g = gameRef.current;
		if (!c || !g) return;
		paint(c, g, g.shake);
	}, []);
	(0, import_react.useEffect)(() => {
		redraw();
	}, [game, redraw]);
	(0, import_react.useEffect)(() => {
		const onResize = () => redraw();
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, [redraw]);
	const act = (0, import_react.useCallback)((dx, dy, descend = false) => {
		setGame((g) => {
			if (!g || g.over) return g;
			const next = step(g, dx, dy, descend);
			if (next !== g) {
				if (descend && next.floor !== g.floor) blip(220);
				else if (next.over) blip(90);
				else blip(next.shake ? 160 : 320);
			}
			return {
				...next,
				shake: 0
			};
		});
	}, []);
	(0, import_react.useEffect)(() => {
		if (!started) return;
		const onKey = (e) => {
			const dir = DIRS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
			if (!dir) return;
			e.preventDefault();
			act(dir[0], dir[1], dir[2]);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [started, act]);
	const onCanvasClick = (e) => {
		const c = canvasRef.current;
		const g = gameRef.current;
		if (!c || !g || g.over) return;
		const rect = c.getBoundingClientRect();
		const tile = Number(c.dataset.tile || 24);
		const ox = Number(c.dataset.ox || 0);
		const oy = Number(c.dataset.oy || 0);
		const x = Math.floor((e.clientX - rect.left - ox) / tile);
		const y = Math.floor((e.clientY - rect.top - oy) / tile);
		const p = g.actors.find((a) => a.id === g.playerId);
		const dx = Math.sign(x - p.x);
		const dy = Math.sign(y - p.y);
		if (dx === 0 && dy === 0 && g.tiles[tileIndex(p.x, p.y)] === 2) {
			act(0, 0, true);
			return;
		}
		if (Math.abs(x - p.x) <= 1 && Math.abs(y - p.y) <= 1) act(dx, dy);
	};
	const begin = () => {
		setGame(newGame());
		setStarted(true);
		blip(440);
	};
	const p = game?.actors.find((a) => a.id === game.playerId);
	const onStairs = game && p ? game.tiles[tileIndex(p.x, p.y)] === 2 : false;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-dvh flex-col bg-bg text-fg lg:flex-row",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between gap-4 border-b border-line px-4 py-3 lg:hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-xl leading-none",
					children: "Rogue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted",
					children: ["Floor ", game?.floor ?? 1]
				})] }), p && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm",
					children: [
						p.hp,
						"/",
						p.maxHp,
						" life"
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: wrapRef,
				className: "relative min-h-[46vh] flex-1 lg:min-h-dvh",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
						ref: canvasRef,
						className: "h-full w-full touch-none",
						onClick: onCanvasClick,
						"aria-label": "Dungeon map"
					}),
					!started && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute inset-0 flex items-end justify-center bg-bg/80 p-6 sm:items-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-none",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-display text-4xl leading-none tracking-tight",
									children: "Rogue"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 text-sm leading-relaxed text-muted",
									children: "A candlelit vault of rooms and corridors. Bump into creatures to fight. Drink vials. Take the stairs down."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
									className: "mt-4 space-y-1 text-sm text-fg",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Arrows, WASD, or tap a neighboring tile to move." }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Stand on the marked stairs and press descend." }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Your deepest floor is remembered on this device." })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: begin,
									className: "mt-6 h-12 w-full rounded-card bg-ember text-bg font-medium",
									children: "Descend"
								})
							]
						})
					}),
					game?.over && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute inset-0 flex items-center justify-center bg-bg/75 p-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full max-w-sm rounded-card border border-line bg-surface p-6 text-center",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-display text-3xl",
									children: "You fall"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 text-sm text-muted",
									children: [
										"Floor ",
										game.floor,
										". The vault keeps your bones."
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-3 text-sm",
									children: ["Deepest reach ", game.best]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: begin,
									className: "mt-5 h-12 w-full rounded-card bg-ember text-bg font-medium",
									children: "Try again"
								})
							]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "flex flex-col gap-3 border-t border-line bg-surface p-4 lg:w-72 lg:border-t-0 lg:border-l",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden lg:block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-3xl leading-none",
							children: "Rogue"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-muted",
							children: "Turn-based vault"
						})]
					}),
					p && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
						className: "grid grid-cols-3 gap-2 text-center text-sm lg:grid-cols-1 lg:text-left",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-card bg-surface-2 px-2 py-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-muted",
									children: "Life"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
									p.hp,
									"/",
									p.maxHp
								] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-card bg-surface-2 px-2 py-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-muted",
									children: "Floor"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: game?.floor })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-card bg-surface-2 px-2 py-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-muted",
									children: "Best"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: game?.best })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-h-16 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs uppercase tracking-wide text-muted",
							children: "Log"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-1 space-y-1 text-sm leading-snug",
							children: (game?.messages ?? ["The stair waits."]).map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
								className: i === 0 ? "text-fg" : "text-muted",
								children: m
							}, `${i}-${m}`))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-2 lg:hidden",
						children: [
							[
								"↖",
								-1,
								-1
							],
							[
								"↑",
								0,
								-1
							],
							[
								"↗",
								1,
								-1
							],
							[
								"←",
								-1,
								0
							],
							[
								"·",
								0,
								0
							],
							[
								"→",
								1,
								0
							],
							[
								"↙",
								-1,
								1
							],
							[
								"↓",
								0,
								1
							],
							[
								"↘",
								1,
								1
							]
						].map(([label, dx, dy]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "h-12 rounded-card bg-surface-2 text-fg",
							onClick: () => act(dx, dy),
							children: label
						}, label))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: !onStairs || game?.over,
						onClick: () => act(0, 0, true),
						className: "h-12 rounded-card bg-ember text-bg font-medium disabled:opacity-40",
						children: onStairs ? "Descend the stairs" : "Find the stairs"
					})
				]
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RogueGame, {});
}
//#endregion
export { Home as component };
