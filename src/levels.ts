export type Vec = { x: number; y: number };

export type Rope = {
  id: string;
  anchor: Vec;
  length: number;
};

export type Star = Vec & {
  id: string;
};

export type Bumper = Vec & {
  r: number;
  boost?: number;
};

export type Saw = Vec & {
  r: number;
  moveType?: 'none' | 'horizontal' | 'vertical' | 'circle';
  moveRange?: number;
  moveSpeed?: number;
};

export type Portal = {
  in: Vec;
  out: Vec;
  outVel: Vec;
  r: number;
  color: string;
};

export type Fan = Vec & {
  w: number;
  h: number;
  force: Vec;
  angle?: number;
};

export type Level = {
  name: string;
  hint: string;
  start: Vec;
  ropes: Rope[];
  stars: Star[];
  goal: Vec;
  bumpers?: Bumper[];
  saws?: Saw[];
  portals?: Portal[];
  fans?: Fan[];
};

export const WORLD_W = 1000;
export const WORLD_H = 640;

export const levels: Level[] = [
  {
    name: "1. Initiation Douce",
    hint: "Coupez la corde au moment opportun pour balancer la boule vers les étoiles.",
    start: { x: 150, y: 300 },
    ropes: [{ id: "1", anchor: { x: 300, y: 100 }, length: 250 }],
    stars: [
      { id: "1", x: 420, y: 320 },
      { id: "2", x: 580, y: 350 },
      { id: "3", x: 740, y: 440 },
    ],
    goal: { x: 860, y: 480 },
  },
  {
    name: "2. Le Double Nœud",
    hint: "Relâchez d'abord la corde de gauche, puis attendez le bon moment pour la seconde.",
    start: { x: 320, y: 280 },
    ropes: [
      { id: "1", anchor: { x: 220, y: 100 }, length: 210 },
      { id: "2", anchor: { x: 420, y: 120 }, length: 190 },
    ],
    stars: [
      { id: "1", x: 500, y: 260 },
      { id: "2", x: 650, y: 220 },
      { id: "3", x: 800, y: 360 },
    ],
    goal: { x: 840, y: 480 },
    bumpers: [{ x: 610, y: 410, r: 45, boost: 1.2 }],
  },
  {
    name: "3. Le Grand Rebond",
    hint: "Servez-vous des trampolines violets pour propulser votre boule dans les airs !",
    start: { x: 260, y: 150 },
    ropes: [{ id: "1", anchor: { x: 130, y: 90 }, length: 143 }],
    stars: [
      { id: "1", x: 280, y: 420 },
      { id: "2", x: 540, y: 200 },
      { id: "3", x: 780, y: 250 },
    ],
    goal: { x: 880, y: 500 },
    bumpers: [
      { x: 360, y: 520, r: 50, boost: 1.4 },
      { x: 660, y: 460, r: 50, boost: 1.3 },
    ],
  },
  {
    name: "4. Danger Rotatif",
    hint: "Attention à la lame de scie ! Attendez que la trajectoire soit dégagée.",
    start: { x: 200, y: 250 },
    ropes: [
      { id: "1", anchor: { x: 360, y: 80 }, length: 280 },
    ],
    stars: [
      { id: "1", x: 380, y: 420 },
      { id: "2", x: 580, y: 240 },
      { id: "3", x: 760, y: 350 },
    ],
    goal: { x: 880, y: 480 },
    saws: [
      { x: 480, y: 350, r: 45, moveType: 'vertical', moveRange: 120, moveSpeed: 2.5 },
    ],
  },
  {
    name: "5. Souffle Ascendant",
    hint: "Les ventilateurs génèrent une puissante colonne d'air qui défie la gravité.",
    start: { x: 160, y: 360 },
    ropes: [
      { id: "1", anchor: { x: 280, y: 150 }, length: 260 }
    ],
    stars: [
      { id: "1", x: 450, y: 400 },
      { id: "2", x: 620, y: 180 },
      { id: "3", x: 800, y: 250 },
    ],
    goal: { x: 860, y: 500 },
    fans: [
      { x: 560, y: 280, w: 120, h: 300, force: { x: 0, y: -1380 } }
    ],
  },
  {
    name: "6. Téléportation Quantique",
    hint: "Entrez dans le portail bleu pour ressortir instantanément par le portail orange.",
    start: { x: 150, y: 150 },
    ropes: [{ id: "1", anchor: { x: 150, y: 50 }, length: 100 }],
    stars: [
      { id: "1", x: 150, y: 320 },
      { id: "2", x: 650, y: 180 },
      { id: "3", x: 820, y: 320 },
    ],
    goal: { x: 850, y: 500 },
    portals: [
      {
        in: { x: 150, y: 480 },
        out: { x: 520, y: 180 },
        outVel: { x: 650, y: -200 },
        r: 40,
        color: "#3b82f6"
      }
    ],
    saws: [
      { x: 350, y: 300, r: 50 }
    ]
  },
  {
    name: "7. Funambule Acrobatique",
    hint: "Passez de corde en corde au vol pour traverser le gouffre de scies.",
    start: { x: 180, y: 300 },
    ropes: [
      { id: "1", anchor: { x: 280, y: 90 }, length: 230 },
      { id: "2", anchor: { x: 540, y: 90 }, length: 240 },
    ],
    stars: [
      { id: "1", x: 390, y: 310 },
      { id: "2", x: 660, y: 300 },
      { id: "3", x: 800, y: 400 },
    ],
    goal: { x: 900, y: 500 },
    saws: [
      { x: 450, y: 560, r: 60 },
      { x: 650, y: 560, r: 60 },
    ]
  },
  {
    name: "8. Le Labyrinthe des Vents",
    hint: "Combinez les courants d'air et les rebonds pour une trajectoire parfaite.",
    start: { x: 120, y: 450 },
    ropes: [{ id: "1", anchor: { x: 220, y: 250 }, length: 220 }],
    stars: [
      { id: "1", x: 360, y: 480 },
      { id: "2", x: 500, y: 150 },
      { id: "3", x: 740, y: 200 },
    ],
    goal: { x: 880, y: 500 },
    fans: [
      { x: 440, y: 200, w: 120, h: 360, force: { x: 0, y: -1550 } }
    ],
    bumpers: [
      { x: 650, y: 320, r: 45, boost: 1.3 }
    ],
    saws: [
      { x: 300, y: 120, r: 50 }
    ]
  },
  {
    name: "9. Timing Millimétré",
    hint: "Trois scies mobiles vous barrent la route. L'observation est votre meilleure arme.",
    start: { x: 140, y: 280 },
    ropes: [{ id: "1", anchor: { x: 300, y: 80 }, length: 240 }],
    stars: [
      { id: "1", x: 350, y: 340 },
      { id: "2", x: 560, y: 250 },
      { id: "3", x: 780, y: 360 },
    ],
    goal: { x: 880, y: 500 },
    saws: [
      { x: 460, y: 260, r: 40, moveType: 'vertical', moveRange: 130, moveSpeed: 3 },
      { x: 680, y: 400, r: 40, moveType: 'vertical', moveRange: 130, moveSpeed: 3 },
    ]
  },
  {
    name: "10. Balistique de Précision",
    hint: "Utilisez la corde de retenue pour ajuster l'angle de tir dans la soufflerie.",
    start: { x: 260, y: 380 },
    ropes: [
      { id: "1", anchor: { x: 160, y: 160 }, length: 250 },
      { id: "2", anchor: { x: 380, y: 200 }, length: 220 },
    ],
    stars: [
      { id: "1", x: 280, y: 250 },
      { id: "2", x: 550, y: 450 },
      { id: "3", x: 760, y: 220 },
    ],
    goal: { x: 880, y: 200 },
    fans: [
      { x: 680, y: 150, w: 220, h: 420, force: { x: 0, y: -1600 } }
    ],
    bumpers: [
      { x: 480, y: 520, r: 50, boost: 1.4 }
    ]
  },
  {
    name: "11. Voyage Interstellaire",
    hint: "Double portail et gravité chaotique. Gardez votre sang-froid.",
    start: { x: 140, y: 140 },
    ropes: [{ id: "1", anchor: { x: 250, y: 80 }, length: 150 }],
    stars: [
      { id: "1", x: 280, y: 220 },
      { id: "2", x: 620, y: 500 },
      { id: "3", x: 820, y: 150 },
    ],
    goal: { x: 900, y: 300 },
    portals: [
      {
        in: { x: 380, y: 360 },
        out: { x: 500, y: 500 },
        outVel: { x: 600, y: 100 },
        r: 45,
        color: "#a855f7"
      },
      {
        in: { x: 720, y: 520 },
        out: { x: 720, y: 150 },
        outVel: { x: 400, y: -300 },
        r: 45,
        color: "#ec4899"
      }
    ],
    saws: [
      { x: 550, y: 280, r: 60, moveType: 'circle', moveRange: 80, moveSpeed: 2 }
    ]
  },
  {
    name: "12. Le Chef-d'Œuvre du Maître",
    hint: "Le test ultime de vos réflexes. Combinez chaque mécanisme pour triompher !",
    start: { x: 160, y: 260 },
    ropes: [
      { id: "1", anchor: { x: 260, y: 60 }, length: 220 },
      { id: "2", anchor: { x: 440, y: 100 }, length: 240 },
    ],
    stars: [
      { id: "1", x: 360, y: 200 },
      { id: "2", x: 600, y: 160 },
      { id: "3", x: 820, y: 400 },
    ],
    goal: { x: 920, y: 520 },
    fans: [
      { x: 520, y: 100, w: 140, h: 320, force: { x: 0, y: -1450 } }
    ],
    bumpers: [
      { x: 740, y: 220, r: 45, boost: 1.5 }
    ],
    saws: [
      { x: 350, y: 480, r: 50, moveType: 'horizontal', moveRange: 100, moveSpeed: 3 },
      { x: 640, y: 450, r: 50, moveType: 'circle', moveRange: 70, moveSpeed: 3 }
    ]
  }
];
