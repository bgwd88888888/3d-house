import { type Attack, type Cue, type Fighter, type Grenade, type Input, type Options, type Point,
  type Sortie, type Weapon, airCooldown, clamp, finalWave, lerp, smooth, waveSize, weapons } from "./rules";
import { at, direction, landing, sight } from "./aim";
import { advance, attacker, makeAllies } from "./formation";
import { dropZone, impactAt, payload } from "./sortie";

export class Battle {
  readonly allies: Fighter[];
  readonly events: Cue[] = [];
  enemies: Fighter[] = [];
  bombs: Grenade[] = [];
  plane: Sortie | null = null;
  phase: "combat" | "resupply" | "won" | "lost" = "combat";
  time = 0;
  wave = 1;
  countdown = 0;
  unspawned = 0;
  hp = 100;
  line = 100;
  invulnerable = 0;
  score = 0;
  kills = 0;
  assists = 0;
  headshots = 0;
  shots = 0;
  hits = 0;
  weapon: Weapon = 0;
  magazines: number[] = weapons.map(w => w.capacity);
  reload = 0;
  swap = 0;
  kick = 0;
  bloom = 0;
  aim = 0;
  cover = 0;
  moving = 0;
  eye = { x: 0, y: 1.68, z: 0 };
  yaw = 0;
  pitch = -.026;
  grenades = 3;
  air = 0;
  throwTime = 0;
  private spawnTime = 0;
  private serial = 0;
  private cooldown = 0;
  private injuredAt = 0;

  constructor(readonly options: Options, private random = Math.random) {
    this.allies = makeAllies(options.allies);
    this.deploy();
  }

  get gun() { return weapons[this.weapon]; }
  get ammo() { return this.magazines[this.weapon]; }
  get fov() { return lerp(58, this.gun.fov, this.aim); }
  get remaining() { return this.unspawned + this.enemies.filter(s => s.hp > 0).length; }
  get ray() { return direction(this.yaw, this.pitch); }
  get finished() { return this.phase === "lost" || this.phase === "won"; }

  look(dx: number, dy: number) {
    this.yaw = clamp(this.yaw + dx, -1.13, 1.13);
    this.pitch = clamp(this.pitch + dy, -.58, .55);
  }

  select(weapon: Weapon) {
    if (this.weapon === weapon || this.finished) return;
    this.weapon = weapon;
    this.aim = this.reload = this.bloom = this.kick = 0;
    this.swap = 1;
    this.events.push({type: "swap"});
  }

  refill() {
    if (this.ammo === this.gun.capacity || this.reload || this.finished || this.throwTime > 0) return;
    this.reload = .001;
    this.events.push({ type: "reload" });
  }

  support(kind: "grenade" | "air") {
    if (this.finished || this.phase !== "combat" || this.cover > .5) return;
    const from = { ...this.eye };
    const {target} = sight(from, this.ray, this.enemies, .012);
    if (kind === "grenade" && this.grenades && this.throwTime <= 0) {
      const aim = landing(from, this.ray, 29, target);
      this.grenades--;
      this.reload = 0;
      this.throwTime = .69;
      this.bombs.push({ start: from, target: aim, elapsed: 0, duration: .55 - aim.z * .027 });
      this.events.push({type: "throw"});
    } else if (kind === "air" && this.air <= 0) {
      const aim = landing(from, this.ray, 46, target);
      aim.z = clamp(aim.z, -43, -10);
      aim.x = clamp(aim.x, aim.z * .47, -aim.z * .47);
      this.plane = { target: aim, elapsed: 0, dropped: 0 };
      this.air = airCooldown;
      this.events.push({type: "air"});
    }
  }

  private deploy() {
    this.phase = "combat";
    this.unspawned = waveSize(this.wave, this.options.difficulty);
    this.spawnTime = 0;
    for (let i = 0; i < Math.min(4 + this.wave, 9); i++) this.spawn();
    this.events.push({type: "wave"});
  }

  private spawn() {
    const rank = waveSize(this.wave, this.options.difficulty) - this.unspawned;
    this.enemies.push(attacker(++this.serial, this.wave, rank, this.options.difficulty, this.random));
    this.unspawned--;
    this.spawnTime = (.82 + this.random() * .75) / (1 + Math.min(1.08, this.wave * .115));
  }

  private wound(s: Fighter, damage: number, via: Attack, head = false) {
    s.hp -= damage;
    const kill = s.hp <= 0;
    if (kill) {
      s.fall = .001;
      s.fire = 0;
      if (via === "ally") this.assists++;
      else this.kills++;
      if (head) this.headshots++;
    }
    const score = kill ? (via === "ally" ? 35 : head ? 150 : 100) : via === "ally" ? 0 : 10;
    this.score += score;
    if (score) this.events.push({type: "hit", head, kill, score, via});
  }

  private fire(touch: boolean) {
    this.magazines[this.weapon]--;
    this.shots++;
    this.cooldown = this.gun.interval;
    const sigma = this.gun.spread * (.2 + this.bloom + this.moving * .45) * (1 - this.aim * .9);
    const ray = direction(this.yaw + (this.random() - .5) * sigma, this.pitch + (this.random() - .5) * sigma);
    const hit = sight(this.eye, ray, this.enemies, (touch ? .012 : .004) * (1 - this.aim * .65));
    const point = hit.target ? at(this.eye, ray, hit.distance) : landing(this.eye, ray, 80);
    this.events.push({type: "fire", weapon: this.weapon}, {type: "impact", point, body: !!hit.target});
    if (this.shots % 3 === 1 || this.weapon !== 0) {
      const from = at(this.eye, this.ray, .94);
      from.x += .14 * (1 - this.aim);
      from.y -= .14 - this.aim * .095;
      this.events.push({type: "tracer", from, to: point, team: "self"});
    }
    if (hit.target) {
      this.hits++;
      this.wound(hit.target, this.gun.damage * (hit.head ? 3 : 1), "rifle", hit.head);
    }
    this.kick = 1;
    this.bloom = Math.min(1, this.bloom + .27);
  }

  private player(dt: number, keys: Input) {
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.cooldown -= dt;
    this.throwTime = Math.max(0, this.throwTime - dt);
    this.swap = Math.max(0, this.swap - dt * 3.1);
    this.kick *= Math.exp(-dt * 13);
    this.bloom *= Math.exp(-dt * 2.6);
    this.cover = smooth(this.cover, Number(keys.cover), dt);
    this.moving = smooth(this.moving, Math.abs(keys.move), dt);
    this.eye.x = clamp(this.eye.x + keys.move * dt * (3.25 - this.aim * 1.88), -3, 3);
    this.eye.y = 1.68 - .69 * this.cover + Math.sin(this.time * 11) * this.moving * .025;
    const ready = !this.reload && !this.swap && !this.throwTime && !keys.cover;
    this.aim = smooth(this.aim, Number(keys.aim && ready), dt, 19);
    if (this.reload) {
      this.reload += dt / this.gun.reload;
      if (this.reload >= 1) {
        this.reload = 0;
        this.magazines[this.weapon] = this.gun.capacity;
        this.events.push({type: "ready"});
      }
    } else if (this.cooldown <= 0 && !this.swap && !this.throwTime) {
      if (!this.ammo) this.refill();
      else if ((keys.fire || keys.tap) && ready && this.cover < .28) this.fire(keys.touch);
    }
    if (this.cover > .85 && this.time - this.injuredAt > .95) this.hp = Math.min(100, this.hp + dt * 15);
  }

  private detonate(point: Point, power: number, via: Attack) {
    this.events.push({type: "burst", point, power});
    for (const s of this.enemies) {
      const distance = Math.hypot(s.x - point.x, s.z - point.z);
      if (s.hp > 0 && distance < power) this.wound(s, distance < power * .85 ? 150 : 70, via);
    }
  }

  private explosives(dt: number) {
    this.air = Math.max(0, this.air - dt);
    for (const bomb of this.bombs) {
      bomb.elapsed += dt;
      if (bomb.elapsed >= bomb.duration) this.detonate(bomb.target, 6.7, "grenade");
    }
    if (this.bombs.length) this.bombs = this.bombs.filter(b => b.elapsed < b.duration);
    const plane = this.plane;
    if (!plane) return;
    plane.elapsed += dt;
    if (plane.dropped < payload && plane.elapsed >= impactAt(plane.dropped)) {
      this.detonate(dropZone(plane.target, plane.dropped++), 8.7, "strike");
    }
    if (plane.elapsed > 6) this.plane = null;
  }

  private defenders(dt: number) {
    for (const a of this.allies) {
      a.fire *= Math.exp(-dt * 16);
      a.timer -= dt;
      if (a.timer > 0) continue;
      let target: Fighter | undefined;
      let nearest = Infinity;
      for (const s of this.enemies) {
        const distance = Math.hypot(s.x - a.x, s.z);
        if (s.hp > 0 && distance < nearest) { target = s; nearest = distance; }
      }
      if (!target) continue;
      a.yaw = Math.atan2(target.x - a.x, target.z - a.z);
      a.fire = 1;
      a.timer = 2.35 + this.random() * 2.1;
      const hit = this.random() < .62 - nearest * .006;
      const to = { x: target.x + (hit ? 0 : 1), y: target.y + 1.12, z: target.z };
      this.events.push({type: "tracer", from: {x: a.x, y: a.y + 1.35, z: a.z - .4}, to, team: "friend"});
      if (hit) this.wound(target, 55, "ally");
    }
  }

  private incoming(s: Fighter) {
    const hit = !this.invulnerable && this.cover < .55 && this.random() < (.56 + s.z * .008) * (1 - this.moving * .32);
    s.fire = 1;
    const to = hit ? { ...this.eye } : { x: this.eye.x + (this.random() - .5) * 7, y: .96, z: -1.54 };
    this.events.push({type: "tracer", from: {x: s.x, y: s.y + .93, z: s.z}, to, team: "enemy"});
    if (hit) {
      this.hp = Math.max(0, this.hp - [5, 9, 13][this.options.difficulty]);
      this.injuredAt = this.time;
      this.invulnerable = .4;
      this.events.push({type: "hurt", side: Math.sign(s.x - this.eye.x)});
    } else this.events.push({type: "impact", point: to, body: false});
  }

  private assault(dt: number) {
    this.spawnTime -= dt;
    if (this.unspawned && this.spawnTime <= 0) this.spawn();
    this.defenders(dt);
    for (const s of this.enemies) {
      if (s.hp <= 0) {
        s.fall += dt * 1.65;
        continue;
      }
      advance(s, dt, this.eye.x);
      if (s.z > -4.3) {
        this.line = Math.max(0, this.line - 20);
        this.events.push({type: "breach"});
        s.hp = 0;
        s.fall = 10;
      } else if (s.timer <= 0 && s.shots && s.z < -8) {
        if (s.hold === 0) s.hold = 1.3;
        if (s.hold < .72) {
          this.incoming(s);
          s.timer = 2.2 + this.random() * 2.1;
          s.shots--;
        }
      }
    }
    this.enemies = this.enemies.filter(s => s.fall < 5);
    if (!this.hp || !this.line) this.phase = "lost";
    else if (!this.remaining) {
      this.score += Math.round(this.line * 2);
      this.phase = this.options.mode === "campaign" && this.wave === finalWave ? "won" : "resupply";
      this.countdown = 7;
    }
  }

  step(dt: number, keys: Input) {
    if (this.finished) return;
    this.time += dt;
    this.player(dt, keys);
    this.explosives(dt);
    if (this.phase === "combat") this.assault(dt);
    else {
      for (const s of this.enemies) s.fall += dt * 1.65;
      for (const a of this.allies) a.fire *= Math.exp(-dt * 16);
      this.enemies = this.enemies.filter(s => s.fall < 5);
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.hp = Math.min(100, this.hp + 40);
        this.line = Math.min(100, this.line + 20);
        this.grenades = Math.min(5, this.grenades + 2);
        this.magazines = weapons.map(w => w.capacity);
        this.reload = 0;
        this.wave++;
        this.deploy();
      }
    }
  }
}
