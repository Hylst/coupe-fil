import { Bumper, Fan, Level, Portal, Saw, Star, WORLD_H, WORLD_W } from './levels';
import { sounds } from './sounds';

export type Vec2 = { x: number; y: number };

export type Particle = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  shape?: 'circle' | 'star' | 'spark';
};

export type CutPoint = {
  x: number;
  y: number;
  time: number;
};

export class GameEngine {
  public x: number = 0;
  public y: number = 0;
  public vx: number = 0;
  public vy: number = 0;
  public radius: number = 26; // Balle plus grosse et plus lourde
  public mass: number = 2.4;  // Masse élevée = forte inertie

  public isDraggingBall: boolean = false;
  public ballDragStart: Vec2 = { x: 0, y: 0 };
  public ballDragCurrent: Vec2 = { x: 0, y: 0 };

  public activeRopes: string[] = [];
  public collectedStars: string[] = [];
  public complete: boolean = false;
  public dead: boolean = false;
  public cutsUsed: number = 0;

  public particles: Particle[] = [];
  private particleIdCounter: number = 0;

  public cutPoints: CutPoint[] = [];

  public level!: Level;

  constructor(level: Level) {
    this.loadLevel(level);
  }

  public loadLevel(level: Level) {
    this.level = level;
    this.x = level.start.x;
    this.y = level.start.y;
    this.vx = 0;
    this.vy = 0;
    this.isDraggingBall = false;
    this.activeRopes = level.ropes.map((r) => r.id);
    this.collectedStars = [];
    this.complete = false;
    this.dead = false;
    this.cutsUsed = 0;
    this.particles = [];
    this.cutPoints = [];

    // Particules d'apparition
    this.spawnParticles(this.x, this.y, 25, '#86efac', 'circle');
  }

  public startBallDrag(x: number, y: number): boolean {
    if (this.complete || this.dead) return false;
    const dist = Math.hypot(this.x - x, this.y - y);
    if (dist < this.radius + 40) { // Détection très accessible (rayon 60px)
      this.isDraggingBall = true;
      this.ballDragStart = { x, y };
      this.ballDragCurrent = { x, y };
      this.spawnParticles(this.x, this.y, 10, '#38bdf8', 'spark');
      return true;
    }
    return false;
  }

  public updateBallDrag(x: number, y: number) {
    if (!this.isDraggingBall) return;
    this.ballDragCurrent = { x, y };
  }

  public endBallDrag() {
    if (!this.isDraggingBall) return;
    this.isDraggingBall = false;
    
    // Slingshot / Lance-pierre : On tire en arrière pour propulser vers l'avant
    const dx = this.ballDragStart.x - this.ballDragCurrent.x;
    const dy = this.ballDragStart.y - this.ballDragCurrent.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 10) {
      sounds.playCut();
      // Propulseur puissant : la masse élevée donne une sensation de poids et d'élan
      const boost = 7.5;
      this.vx += (dx * boost) / Math.sqrt(this.mass);
      this.vy += (dy * boost) / Math.sqrt(this.mass);
      this.spawnParticles(this.x, this.y, 25, '#f59e0b', 'spark');
    }
  }

  public applyImpulse(fx: number, fy: number) {
    if (this.complete || this.dead) return;
    sounds.playBounce();
    // L'impulsion est atténuée par la masse : il faut plus d'énergie pour bouger une balle lourde
    this.vx += fx / this.mass;
    this.vy += fy / this.mass;
    this.spawnParticles(this.x, this.y, 15, '#38bdf8', 'circle');
  }

  public addCutPoint(x: number, y: number) {
    if (this.complete || this.dead) return;
    const now = performance.now();
    this.cutPoints.push({ x, y, time: now });

    // Conserver seulement les points des 250 dernières millisecondes
    this.cutPoints = this.cutPoints.filter((p) => now - p.time < 250);

    // Vérifier les coupes de corde avec le dernier segment
    if (this.cutPoints.length >= 2) {
      const p1 = this.cutPoints[this.cutPoints.length - 2];
      const p2 = this.cutPoints[this.cutPoints.length - 1];

      this.level.ropes.forEach((rope) => {
        if (!this.activeRopes.includes(rope.id)) return;
        // La corde va de rope.anchor à la balle (this.x, this.y)
        if (this.segmentsIntersect(p1, p2, rope.anchor, { x: this.x, y: this.y })) {
          this.cutRope(rope.id, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
        }
      });
    }
  }

  public cutRope(id: string, cutX?: number, cutY?: number) {
    if (!this.activeRopes.includes(id) || this.complete || this.dead) return;
    this.activeRopes = this.activeRopes.filter((r) => r !== id);
    this.cutsUsed++;
    sounds.playCut();

    const rope = this.level.ropes.find((r) => r.id === id);
    if (rope) {
      const cx = cutX ?? (rope.anchor.x + this.x) / 2;
      const cy = cutY ?? (rope.anchor.y + this.y) / 2;
      this.spawnParticles(cx, cy, 15, '#fde047', 'spark');
    }
  }

  public update(dt: number, totalTime: number) {
    // Nettoyage de la lame de coupe
    const now = performance.now();
    this.cutPoints = this.cutPoints.filter((p) => now - p.time < 200);

    // Mise à jour des particules
    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
    });
    this.particles = this.particles.filter((p) => p.life < p.maxLife);

    if (this.complete || this.dead) return;

    // --- BOUCLE DE PHYSIQUE SOUS-ÉCHANTILLONNÉE (Sub-stepping pour stabilité) ---
    // Ralenti à 15% (Bullet Time) pendant qu'on vise avec le lance-pierre !
    const activeDt = this.isDraggingBall ? dt * 0.15 : dt;
    const steps = 8;
    const subDt = activeDt / steps;

    for (let s = 0; s < steps; s++) {
      // 1. Gravité (constante, indépendante de la masse comme dans la réalité)
      let accX = 0;
      let accY = 980; // Gravité plus forte : la balle lourde tombe avec autorité

      // 2. Ventilateurs (Forces) — fournissent une accélération directe (colonne d'air)
      this.level.fans?.forEach((fan: Fan) => {
        if (this.x > fan.x && this.x < fan.x + fan.w && this.y > fan.y && this.y < fan.y + fan.h) {
          accX += fan.force.x;
          accY += fan.force.y;
          // Particules de vent occasionnelles
          if (Math.random() < 0.1) {
            this.spawnParticles(this.x + (Math.random() - 0.5) * 30, this.y, 1, '#93c5fd', 'circle');
          }
        }
      });

      // 3. Intégration de vitesse
      this.vx += accX * subDt;
      this.vy += accY * subDt;

      // Friction de l'air très faible : la balle lourde conserve son inertie et balance longtemps
      const airDrag = Math.pow(0.9985, subDt * 60);
      this.vx *= airDrag;
      this.vy *= airDrag;

      this.x += this.vx * subDt;
      this.y += this.vy * subDt;

      // 4. Contraintes des cordes
      this.level.ropes.forEach((rope) => {
        if (!this.activeRopes.includes(rope.id)) return;
        const dx = this.x - rope.anchor.x;
        const dy = this.y - rope.anchor.y;
        const dist = Math.hypot(dx, dy);

        if (dist > rope.length) {
          // Tirer la balle vers l'ancre pour maintenir la longueur
          const diff = dist - rope.length;
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);

          this.x -= nx * diff;
          this.y -= ny * diff;

          // Supprimer la vitesse radiale (tension de la corde)
          const radialVel = this.vx * nx + this.vy * ny;
          if (radialVel > 0) {
            this.vx -= radialVel * nx;
            this.vy -= radialVel * ny;
          }
        }
      });

      // 5. Collisions avec les bords du monde
      if (this.x < this.radius) {
        this.x = this.radius;
        this.vx = -this.vx * 0.6;
      } else if (this.x > WORLD_W - this.radius) {
        this.x = WORLD_W - this.radius;
        this.vx = -this.vx * 0.6;
      }
      if (this.y < this.radius) {
        this.y = this.radius;
        this.vy = -this.vy * 0.6;
      } else if (this.y > WORLD_H - this.radius) {
        this.y = WORLD_H - this.radius;
        this.vy = -this.vy * 0.5;
        this.vx *= 0.9;
      }

      // 6. Bumpers (Rebondisseurs)
      this.level.bumpers?.forEach((bumper: Bumper) => {
        const dx = this.x - bumper.x;
        const dy = this.y - bumper.y;
        const dist = Math.hypot(dx, dy);
        const minDist = this.radius + bumper.r;

        if (dist < minDist) {
          sounds.playBounce();
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);

          this.x = bumper.x + nx * minDist;
          this.y = bumper.y + ny * minDist;

          const dot = this.vx * nx + this.vy * ny;
          const boost = bumper.boost ?? 1.3;
          if (dot < 0) {
            this.vx -= 1.8 * dot * nx;
            this.vy -= 1.8 * dot * ny;
          }
          this.vx += nx * 350 * boost;
          this.vy += ny * 350 * boost;

          this.spawnParticles(this.x, this.y, 10, '#c084fc', 'spark');
        }
      });

      // 7. Portails de téléportation
      this.level.portals?.forEach((portal: Portal) => {
        const distIn = Math.hypot(this.x - portal.in.x, this.y - portal.in.y);
        if (distIn < portal.r + this.radius - 10) {
          sounds.playPortal();
          this.spawnParticles(this.x, this.y, 20, portal.color, 'circle');
          // Téléportation vers 'out'
          this.x = portal.out.x;
          this.y = portal.out.y;
          this.vx = portal.outVel.x;
          this.vy = portal.outVel.y;
          this.spawnParticles(this.x, this.y, 20, portal.color, 'spark');
        }
      });

      // 8. Scies (Échec)
      this.level.saws?.forEach((sawBase: Saw) => {
        const sawPos = this.getSawPosition(sawBase, totalTime);
        const dist = Math.hypot(this.x - sawPos.x, this.y - sawPos.y);
        if (dist < this.radius + sawBase.r - 6) {
          this.die();
        }
      });

      // 9. Collecte des étoiles
      this.level.stars.forEach((star: Star) => {
        if (!this.collectedStars.includes(star.id)) {
          const dist = Math.hypot(this.x - star.x, this.y - star.y);
          if (dist < this.radius + 22) {
            this.collectedStars.push(star.id);
            sounds.playStar();
            this.spawnParticles(star.x, star.y, 25, '#fef08a', 'star');
          }
        }
      });

      // 10. Objectif (Panier de Victoire)
      const distGoal = Math.hypot(this.x - this.level.goal.x, this.y - (this.level.goal.y + 15));
      if (distGoal < 42 && this.activeRopes.length === 0) {
        this.win();
      }
    }

    // Traînée de particules derrière la balle pour un bel effet visuel
    if (Math.hypot(this.vx, this.vy) > 80 && Math.random() < 0.4) {
      this.spawnParticles(this.x, this.y, 1, '#a3e635', 'circle', 0.4);
    }
  }

  public getSawPosition(saw: Saw, totalTime: number): Vec2 {
    if (!saw.moveType || saw.moveType === 'none') {
      return { x: saw.x, y: saw.y };
    }
    const range = saw.moveRange ?? 100;
    const speed = saw.moveSpeed ?? 2.5;
    const offset = Math.sin(totalTime * speed) * range;

    if (saw.moveType === 'horizontal') {
      return { x: saw.x + offset, y: saw.y };
    }
    if (saw.moveType === 'vertical') {
      return { x: saw.x, y: saw.y + offset };
    }
    if (saw.moveType === 'circle') {
      const cx = saw.x + Math.cos(totalTime * speed) * range;
      const cy = saw.y + Math.sin(totalTime * speed) * range;
      return { x: cx, y: cy };
    }
    return { x: saw.x, y: saw.y };
  }

  private die() {
    if (this.dead || this.complete) return;
    this.dead = true;
    sounds.playDead();
    this.spawnParticles(this.x, this.y, 40, '#ef4444', 'spark', 1.2);
  }

  private win() {
    if (this.complete || this.dead) return;
    this.complete = true;
    sounds.playWin();
    this.spawnParticles(this.level.goal.x, this.level.goal.y, 50, '#10b981', 'star', 1.5);
  }

  public spawnParticles(x: number, y: number, count: number, color: string, shape: 'circle' | 'star' | 'spark', maxLife: number = 0.6) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 180 + 20;
      this.particles.push({
        id: this.particleIdCounter++,
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40, // léger élan vers le haut
        color,
        size: Math.random() * 6 + 4,
        alpha: 1,
        life: 0,
        maxLife: maxLife * (0.8 + Math.random() * 0.4),
        shape,
      });
    }
  }

  // Fonctions utilitaires d'intersection de segments pour la lame de coupe
  private segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
    const ccw = (p1: Vec2, p2: Vec2, p3: Vec2) => (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  }
}
