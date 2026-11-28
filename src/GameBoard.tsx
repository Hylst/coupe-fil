import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Trophy, RotateCcw, Play, AlertCircle } from 'lucide-react';
import { Level, Saw, WORLD_H, WORLD_W } from './levels';
import { GameEngine, CutPoint } from './gameEngine';
import { sounds } from './sounds';

type GameBoardProps = {
  level: Level;
  levelIndex: number;
  totalLevels: number;
  onNextLevel: () => void;
  onResetLevel: () => void;
  onSelectLevel: (idx: number) => void;
  unlockedIndex: number;
  bestStars: number[];
  onLevelComplete: (starsCount: number) => void;
};

export const GameBoard: React.FC<GameBoardProps> = ({
  level,
  levelIndex,
  onNextLevel,
  onResetLevel,
  bestStars,
  onLevelComplete,
}) => {
  const [engine, setEngine] = useState<GameEngine>(() => new GameEngine(level));
  const [, setTick] = useState(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const isPointerDownRef = useRef(false);

  // Recharge le moteur si le niveau change
  useEffect(() => {
    const newEngine = new GameEngine(level);
    setEngine(newEngine);
    sounds.startMusic();
  }, [level]);

  // Boucle d'animation principale à 60 IPS
  useEffect(() => {
    let raf: number;
    let lastTime = performance.now();
    const startTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.033); // max 30ms step
      lastTime = time;
      const totalSimulationTime = (time - startTime) / 1000;

      engine.update(dt, totalSimulationTime);

      // Déclencher un re-render React pour afficher le nouvel état
      setTick((t) => t + 1);

      // Gérer la victoire et déclencher les confettis une fois
      if (engine.complete) {
        onLevelComplete(engine.collectedStars.length);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine, onLevelComplete]);

  // Déclenche des confettis en cas de victoire
  useEffect(() => {
    if (engine.complete) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#fde047', '#38bdf8', '#86efac', '#c084fc'],
      });
    }
  }, [engine.complete]);

  // Commandes de souris / tactiles (Slashing & Visée Lance-pierre)
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    sounds.startMusic();
    isPointerDownRef.current = true;
    const svg = svgRef.current;
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const transformed = pt.matrixTransform(svg.getScreenCTM()?.inverse());
    
    // Teste d'abord si on saisit la boule (Slingshot)
    const isBallGrabbed = engine.startBallDrag(transformed.x, transformed.y);
    if (!isBallGrabbed) {
      engine.addCutPoint(transformed.x, transformed.y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isPointerDownRef.current) return;
    const svg = svgRef.current;
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const transformed = pt.matrixTransform(svg.getScreenCTM()?.inverse());
    
    if (engine.isDraggingBall) {
      engine.updateBallDrag(transformed.x, transformed.y);
    } else {
      engine.addCutPoint(transformed.x, transformed.y);
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    if (engine.isDraggingBall) {
      engine.endBallDrag();
    }
  };

  // Rendu visuel de la visée Lance-pierre (Slingshot)
  const renderSlingshot = () => {
    if (!engine.isDraggingBall) return null;
    const dx = engine.ballDragStart.x - engine.ballDragCurrent.x;
    const dy = engine.ballDragStart.y - engine.ballDragCurrent.y;
    
    const targetX = engine.x + dx * 2.5;
    const targetY = engine.y + dy * 2.5;

    return (
      <g className="pointer-events-none">
        <line
          x1={engine.x}
          y1={engine.y}
          x2={engine.ballDragCurrent.x}
          y2={engine.ballDragCurrent.y}
          stroke="#f59e0b"
          strokeWidth="6"
          strokeDasharray="6 6"
          opacity="0.8"
        />
        <line
          x1={engine.x}
          y1={engine.y}
          x2={targetX}
          y2={targetY}
          stroke="#10b981"
          strokeWidth="8"
          strokeLinecap="round"
          filter="url(#glow-portal)"
        />
        <circle cx={targetX} cy={targetY} r="8" fill="#ecfdf5" filter="url(#glow-portal)" />
        <text x={targetX} y={targetY - 15} textAnchor="middle" fill="#10b981" fontSize="16" fontWeight="900">
          🚀 IMPULSION
        </text>
      </g>
    );
  };

  // Temps pour l'animation des scies/dents affichées
  const simTime = performance.now() / 1000;

  // Calcul du tracé de la lame de coupe (Slash Laser Trail)
  const renderCutTrail = () => {
    if (engine.cutPoints.length < 2) return null;
    const pts = engine.cutPoints;
    const d = pts.reduce((acc: string, pt: CutPoint, idx: number) => {
      return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
    }, '');

    return (
      <g className="pointer-events-none">
        <path d={d} fill="none" stroke="#38bdf8" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" filter="url(#glow-blue)" />
        <path d={d} fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  };

  return (
    <div className="relative flex flex-col items-center w-full max-w-6xl mx-auto select-none touch-none">
      {/* Zone principale de jeu SVG */}
      <div className="relative w-full aspect-[1000/640] rounded-3xl overflow-hidden border-4 border-slate-700/80 bg-gradient-to-b from-[#0f172a] via-[#1e1b4b] to-[#020617] shadow-[0_0_50px_rgba(0,0,0,0.8)] flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
          className="w-full h-full block cursor-crosshair"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <filter id="glow-star" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-portal" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="8" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-blue" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="ball-grad" cx="30%" cy="30%">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="60%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e40af" />
            </radialGradient>
            <linearGradient id="metal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="50%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id="wood" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            </pattern>
          </defs>

          {/* Grille de fond futuriste/tech */}
          <rect width={WORLD_W} height={WORLD_H} fill="url(#grid)" />

          {/* Astuce du niveau en filigrane sur le fond */}
          <text x={WORLD_W / 2} y="80" textAnchor="middle" fill="#94a3b8" fontSize="22" fontWeight="600" opacity="0.35" className="tracking-wide pointer-events-none">
            💡 Astuce : {level.hint}
          </text>

          {/* Ventilateurs (Fans) */}
          {level.fans?.map((fan, i) => (
            <g key={`fan-${i}`} className="pointer-events-none">
              <rect x={fan.x} y={fan.y} width={fan.w} height={fan.h} fill="url(#glow-blue)" opacity="0.08" />
              {/* Flèches de courant d'air animées */}
              {Array.from({ length: 5 }).map((_, arrIdx) => {
                const yOffset = ((simTime * 250 + arrIdx * (fan.h / 5)) % fan.h);
                return (
                  <path
                    key={`air-${arrIdx}`}
                    d={`M ${fan.x + fan.w / 2} ${fan.y + fan.h - yOffset} l -15 15 m 15 -15 l 15 15`}
                    fill="none"
                    stroke="#7dd3fc"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.4"
                  />
                );
              })}
              {/* Buse du ventilateur */}
              <rect x={fan.x + 10} y={fan.y + fan.h - 15} width={fan.w - 20} height={20} fill="#334155" rx="6" stroke="#64748b" strokeWidth="2" />
            </g>
          ))}

          {/* Bumpers (Rebondisseurs) */}
          {level.bumpers?.map((b, i) => (
            <g key={`bumper-${i}`} className="pointer-events-none">
              <circle cx={b.x} cy={b.y} r={b.r} fill="#7e22ce" opacity="0.2" filter="url(#glow-portal)" />
              <circle cx={b.x} cy={b.y} r={b.r} fill="#a855f7" stroke="#e879f9" strokeWidth="5" strokeDasharray="10 6">
                <animateTransform attributeName="transform" type="rotate" from={`0 ${b.x} ${b.y}`} to={`360 ${b.x} ${b.y}`} dur="6s" repeatCount="indefinite" />
              </circle>
              <circle cx={b.x} cy={b.y} r={b.r * 0.6} fill="#c084fc" />
              <text x={b.x} y={b.y + 6} textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="900">🚀</text>
            </g>
          ))}

          {/* Portails */}
          {level.portals?.map((p, i) => (
            <g key={`portal-${i}`} className="pointer-events-none">
              {/* Portail d'entrée */}
              <circle cx={p.in.x} cy={p.in.y} r={p.r} fill="none" stroke={p.color} strokeWidth="8" filter="url(#glow-portal)">
                <animateTransform attributeName="transform" type="rotate" from={`0 ${p.in.x} ${p.in.y}`} to={`-360 ${p.in.x} ${p.in.y}`} dur="3s" repeatCount="indefinite" />
              </circle>
              <circle cx={p.in.x} cy={p.in.y} r={p.r * 0.7} fill={p.color} opacity="0.4" />
              <text x={p.in.x} y={p.in.y + 5} textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="bold">ENTRÉE</text>

              {/* Portail de sortie */}
              <circle cx={p.out.x} cy={p.out.y} r={p.r} fill="none" stroke="#f97316" strokeWidth="8" filter="url(#glow-portal)">
                <animateTransform attributeName="transform" type="rotate" from={`0 ${p.out.x} ${p.out.y}`} to={`360 ${p.out.x} ${p.out.y}`} dur="3s" repeatCount="indefinite" />
              </circle>
              <circle cx={p.out.x} cy={p.out.y} r={p.r * 0.7} fill="#f97316" opacity="0.4" />
              <text x={p.out.x} y={p.out.y + 5} textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="bold">SORTIE</text>
            </g>
          ))}

          {/* Objectif (Goal Basket) */}
          <g className="pointer-events-none">
            <ellipse cx={level.goal.x} cy={level.goal.y + 15} rx="50" ry="16" fill="#000000" opacity="0.6" />
            <path
              d={`M ${level.goal.x - 55} ${level.goal.y - 10} L ${level.goal.x - 40} ${level.goal.y + 40} L ${level.goal.x + 40} ${level.goal.y + 40} L ${level.goal.x + 55} ${level.goal.y - 10}`}
              fill="url(#wood)"
              stroke="#f59e0b"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Lueur magique dans le panier */}
            <ellipse cx={level.goal.x} cy={level.goal.y + 5} rx="38" ry="10" fill="#10b981" opacity="0.6" filter="url(#glow-portal)" />
            <text x={level.goal.x} y={level.goal.y + 26} textAnchor="middle" fill="#ecfdf5" fontSize="15" fontWeight="900" className="tracking-widest uppercase">
              Victoire
            </text>
          </g>

          {/* Étoiles à collecter */}
          {level.stars.map((s) => {
            const isCollected = engine.collectedStars.includes(s.id);
            // Points d'une belle étoile à 5 branches
            const pts = Array.from({ length: 10 }).map((_, idx) => {
              const r = idx % 2 === 0 ? 22 : 9;
              const angle = -Math.PI / 2 + (idx * Math.PI) / 5;
              return `${s.x + Math.cos(angle) * r},${s.y + Math.sin(angle) * r}`;
            }).join(' ');

            return (
              <g
                key={`star-${s.id}`}
                className={`transition-all duration-500 pointer-events-none ${isCollected ? 'scale-150 opacity-0' : 'scale-100 opacity-100'}`}
                style={{ transformOrigin: `${s.x}px ${s.y}px` }}
              >
                <polygon points={pts} fill="#facc15" stroke="#ca8a04" strokeWidth="3" filter="url(#glow-star)">
                  <animateTransform attributeName="transform" type="rotate" from={`0 ${s.x} ${s.y}`} to={`360 ${s.x} ${s.y}`} dur="8s" repeatCount="indefinite" />
                </polygon>
                <circle cx={s.x} cy={s.y} r="4" fill="#fef08a" />
              </g>
            );
          })}

          {/* Scies Circulaires (Saws) */}
          {level.saws?.map((sawBase: Saw, i) => {
            const sawPos = engine.getSawPosition(sawBase, simTime);
            // Dessin des dents de la scie
            const teeth = Array.from({ length: 12 }).map((_, tIdx) => {
              const a = (tIdx * Math.PI) / 6;
              const nextA = ((tIdx + 0.5) * Math.PI) / 6;
              const rOut = sawBase.r;
              const rIn = sawBase.r * 0.75;
              return `L ${sawPos.x + Math.cos(a) * rOut} ${sawPos.y + Math.sin(a) * rOut} L ${sawPos.x + Math.cos(nextA) * rIn} ${sawPos.y + Math.sin(nextA) * rIn}`;
            }).join(' ');
            const d = `M ${sawPos.x + sawBase.r * 0.75} ${sawPos.y} ${teeth} Z`;

            return (
              <g key={`saw-${i}`} className="pointer-events-none">
                <circle cx={sawPos.x} cy={sawPos.y} r={sawBase.r + 5} fill="#ef4444" opacity="0.25" filter="url(#glow-portal)" />
                {/* Dents rotatives animées */}
                <path d={d} fill="url(#metal)" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round">
                  <animateTransform attributeName="transform" type="rotate" from={`0 ${sawPos.x} ${sawPos.y}`} to={`360 ${sawPos.x} ${sawPos.y}`} dur="1s" repeatCount="indefinite" />
                </path>
                {/* Axe central */}
                <circle cx={sawPos.x} cy={sawPos.y} r={sawBase.r * 0.3} fill="#1e293b" stroke="#ef4444" strokeWidth="4" />
                <circle cx={sawPos.x} cy={sawPos.y} r={sawBase.r * 0.1} fill="#ffffff" />
              </g>
            );
          })}

          {/* Cordes actives */}
          {level.ropes.map((rope) => {
            const isActive = engine.activeRopes.includes(rope.id);
            if (!isActive) return null;

            return (
              <g key={`rope-${rope.id}`}>
                {/* Ligne épaisse de détection / halo cliquable */}
                <line
                  x1={rope.anchor.x}
                  y1={rope.anchor.y}
                  x2={engine.x}
                  y2={engine.y}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="28"
                  strokeLinecap="round"
                  className="cursor-pointer hover:stroke-white/20 transition-all"
                  onClick={() => engine.cutRope(rope.id)}
                />

                {/* Corde tressée visuelle */}
                <line
                  x1={rope.anchor.x}
                  y1={rope.anchor.y}
                  x2={engine.x}
                  y2={engine.y}
                  stroke="#d97706"
                  strokeWidth="7"
                  strokeLinecap="round"
                  className="pointer-events-none"
                />
                <line
                  x1={rope.anchor.x}
                  y1={rope.anchor.y}
                  x2={engine.x}
                  y2={engine.y}
                  stroke="#fef3c7"
                  strokeWidth="3"
                  strokeDasharray="8 6"
                  strokeLinecap="round"
                  className="pointer-events-none"
                />

                {/* Point d'ancrage avec icône */}
                <circle cx={rope.anchor.x} cy={rope.anchor.y} r="18" fill="#334155" stroke="#f59e0b" strokeWidth="4" className="pointer-events-none" />
                <circle cx={rope.anchor.x} cy={rope.anchor.y} r="6" fill="#fef3c7" className="pointer-events-none" />
              </g>
            );
          })}

          {/* Particules d'effets (Étincelles, Coupes, Explosion) */}
          {engine.particles.map((p) => {
            if (p.shape === 'star') {
              return (
                <text key={`part-${p.id}`} x={p.x} y={p.y} fill={p.color} fontSize={p.size * 3} opacity={p.alpha} textAnchor="middle" className="pointer-events-none font-bold">
                  ★
                </text>
              );
            }
            if (p.shape === 'spark') {
              return (
                <rect
                  key={`part-${p.id}`}
                  x={p.x}
                  y={p.y}
                  width={p.size * 1.5}
                  height={p.size * 1.5}
                  fill={p.color}
                  opacity={p.alpha}
                  className="pointer-events-none"
                  transform={`rotate(${p.life * 500} ${p.x} ${p.y})`}
                />
              );
            }
            return <circle key={`part-${p.id}`} cx={p.x} cy={p.y} r={p.size} fill={p.color} opacity={p.alpha} className="pointer-events-none" />;
          })}

          {/* Tracé de slash au pointeur */}
          {renderCutTrail()}

          {/* Rendu visuel Lance-pierre Slingshot */}
          {renderSlingshot()}

          {/* Balle Pendule / Balancier */}
          {!engine.dead && (
            <g transform={`translate(${engine.x}, ${engine.y})`} className="pointer-events-none">
              {/* Lueur magique */}
              <circle r={engine.radius + 10} fill="#60a5fa" opacity="0.25" filter="url(#glow-portal)" />
              {/* Corps de la balle */}
              <circle r={engine.radius} fill="url(#ball-grad)" stroke="#93c5fd" strokeWidth="4" />
              {/* Reflet brillant */}
              <ellipse cx="-6" cy="-8" rx="6" ry="4" fill="#ffffff" opacity="0.8" transform="rotate(-30)" />
            </g>
          )}
        </svg>

        {/* --- FENÊTRES OVERLAY (VICTOIRE / DÉFAITE) --- */}
        {engine.complete && (
          <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in zoom-in duration-300">
            <div className="bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-emerald-500 rounded-3xl p-8 max-w-md w-full text-center shadow-[0_0_50px_rgba(16,185,129,0.5)]">
              <div className="inline-flex p-4 rounded-full bg-emerald-500/20 text-emerald-400 mb-4 animate-bounce">
                <Trophy className="w-16 h-16" />
              </div>
              <h2 className="text-4xl font-black text-white tracking-tight mb-2">Niveau {levelIndex + 1} Validé !</h2>
              <p className="text-slate-300 mb-6 font-medium">Record sur ce niveau : {bestStars[levelIndex]} / 3 étoiles.</p>

              {/* Affichage des étoiles obtenues */}
              <div className="flex justify-center gap-4 mb-8">
                {[1, 2, 3].map((starIdx) => {
                  const hasStar = starIdx <= engine.collectedStars.length;
                  return (
                    <div
                      key={`res-star-${starIdx}`}
                      className={`transition-all duration-700 transform ${hasStar ? 'scale-125 rotate-12 text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]' : 'scale-90 text-slate-600'}`}
                    >
                      <Sparkles className="w-14 h-14 fill-current" />
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={onResetLevel}
                  className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-bold bg-slate-700 hover:bg-slate-600 text-white transition-all shadow-lg active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" /> Rejouer
                </button>
                <button
                  onClick={onNextLevel}
                  className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white transition-all shadow-[0_10px_25px_rgba(16,185,129,0.4)] active:scale-95 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" /> Suivant
                </button>
              </div>
            </div>
          </div>
        )}

        {engine.dead && (
          <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in zoom-in duration-300">
            <div className="bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-rose-500 rounded-3xl p-8 max-w-md w-full text-center shadow-[0_0_50px_rgba(244,63,94,0.5)]">
              <div className="inline-flex p-4 rounded-full bg-rose-500/20 text-rose-400 mb-4 animate-pulse">
                <AlertCircle className="w-16 h-16" />
              </div>
              <h2 className="text-4xl font-black text-white tracking-tight mb-2">Boule Détruite !</h2>
              <p className="text-slate-300 mb-8 font-medium">Aïe ! Attention aux pièges et lames affûtées. Changez de stratégie et retentez votre chance !</p>

              <button
                onClick={onResetLevel}
                className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-lg bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white transition-all shadow-[0_10px_25px_rgba(244,63,94,0.4)] active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-6 h-6" /> Réessayer
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- DASHBOARD / CONTROL DECK MODERNISÉ --- */}
      <div className="w-full mt-6 flex flex-col lg:flex-row items-stretch justify-between gap-6">
        {/* Module 1 : Actions & Relancer (Reset le plus fiable) */}
        <div className="bg-slate-900/80 border border-slate-700/80 rounded-3xl p-6 flex flex-col justify-between flex-1 lg:max-w-xs backdrop-blur shadow-xl">
          <div>
            <h3 className="text-xs uppercase font-black tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <span>🎮 Progression</span>
            </h3>
            <div className="flex items-center gap-3">
              <button
                onClick={() => { sounds.playClick(); onResetLevel(); }}
                className="flex-1 flex items-center justify-center gap-2 py-4 px-4 rounded-2xl font-black text-sm bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white transition-all shadow-lg shadow-sky-500/25 active:scale-95 cursor-pointer hover:rotate-1"
              >
                <RotateCcw className="w-5 h-5 text-white animate-spin" style={{ animationDuration: '6s' }} /> Relancer
              </button>
              <button
                onClick={() => { sounds.playClick(); onNextLevel(); }}
                className="flex items-center justify-center gap-2 py-4 px-5 rounded-2xl font-bold text-sm bg-slate-800 hover:bg-slate-700 text-slate-200 transition border border-slate-700 active:scale-95 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current text-emerald-400" /> Passer
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Étoiles : <strong className="text-yellow-400 font-black">{engine.collectedStars.length}/3</strong></span>
            <span>Coupes : <strong className="text-sky-400 font-black">{engine.cutsUsed}</strong></span>
          </div>
        </div>

        {/* Module 2 : Poussées & Balancier en direct (Live Impulse) */}
        <div className="bg-gradient-to-br from-indigo-950/90 via-slate-900/90 to-slate-900/90 border-2 border-indigo-500/40 rounded-3xl p-6 flex-1 flex flex-col justify-between backdrop-blur shadow-2xl">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h3 className="text-xs uppercase font-black tracking-widest text-indigo-300 flex items-center gap-1.5">
                <span>⚡ Contrôle d'Impulsion Direct</span>
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-black text-[10px] uppercase tracking-wider animate-pulse">Nouveau</span>
            </div>
            <p className="text-xs text-slate-300/90 mb-4 leading-relaxed">
              Touchez et glissez la boule pour viser avec le lance-pierre, ou donnez des impulsions en direct pour osciller et éviter les pièges !
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 font-black text-xs">
            <button
              onClick={() => engine.applyImpulse(-1300, -520)}
              disabled={engine.complete || engine.dead}
              className="py-3 px-2 rounded-2xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-100 border border-indigo-500/50 transition active:scale-95 shadow-lg hover:border-indigo-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex flex-col items-center gap-1 hover:-translate-y-0.5"
            >
              <span className="text-lg sm:text-xl">⬅️</span>
              <span>Pousser Gauche</span>
            </button>
            <button
              onClick={() => engine.applyImpulse(0, -2000)}
              disabled={engine.complete || engine.dead}
              className="py-3 px-2 rounded-2xl bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-100 border border-emerald-500/50 transition active:scale-95 shadow-lg hover:border-emerald-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex flex-col items-center gap-1 hover:-translate-y-0.5"
            >
              <span className="text-lg sm:text-xl">⬆️</span>
              <span>Propulser Haut</span>
            </button>
            <button
              onClick={() => engine.applyImpulse(1300, -520)}
              disabled={engine.complete || engine.dead}
              className="py-3 px-2 rounded-2xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-100 border border-indigo-500/50 transition active:scale-95 shadow-lg hover:border-indigo-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex flex-col items-center gap-1 hover:-translate-y-0.5"
            >
              <span className="text-lg sm:text-xl">➡️</span>
              <span>Pousser Droite</span>
            </button>
          </div>
        </div>

        {/* Module 3 : Raccourcis de Coupe de Cordes */}
        <div className="bg-slate-900/80 border border-slate-700/80 rounded-3xl p-6 flex flex-col justify-between flex-1 lg:max-w-xs backdrop-blur shadow-xl">
          <h3 className="text-xs uppercase font-black tracking-widest text-slate-400 mb-3 flex items-center gap-2">
            <span>✂️ Trancher les Cordes</span>
          </h3>

          <div className="grid grid-cols-2 gap-3 flex-1 items-center">
            {level.ropes.map((r) => {
              const isActive = engine.activeRopes.includes(r.id);
              return (
                <button
                  key={`btn-rope-${r.id}`}
                  onClick={() => engine.cutRope(r.id)}
                  disabled={!isActive || engine.complete || engine.dead}
                  className={`py-3 px-3 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${isActive ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white shadow-lg shadow-orange-500/25 active:scale-95 cursor-pointer hover:scale-105' : 'bg-slate-950/60 text-slate-600 border border-slate-800 cursor-not-allowed opacity-50'}`}
                >
                  <span>Corde {r.id}</span>
                </button>
              );
            })}
            {level.ropes.length === 0 && (
              <div className="col-span-2 text-center text-xs text-slate-500 py-4 italic">
                Toutes cordes tranchées
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
