import { useCallback, useState } from 'react';
import { Volume2, VolumeX, Music, Maximize, Minimize, HelpCircle, Trophy, Sparkles } from 'lucide-react';
import { levels } from './levels';
import { GameBoard } from './GameBoard';
import { sounds } from './sounds';

export default function App() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [unlockedIndex, setUnlockedIndex] = useState(0);
  const [bestStars, setBestStars] = useState<number[]>(() => levels.map(() => 0));
  const [resetCount, setResetCount] = useState(0);
  
  const [musicMuted, setMusicMuted] = useState<boolean>(sounds.musicMuted);
  const [fxMuted, setFxMuted] = useState<boolean>(sounds.fxMuted);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const totalStars = bestStars.reduce((acc, v) => acc + v, 0);

  // Bascule du mode Plein Écran
  const toggleFullscreen = () => {
    sounds.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(() => {
        // Ignorer si le navigateur bloque
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch(() => {});
    }
  };

  // Commandes audio
  const handleToggleMusic = () => {
    sounds.playClick();
    const isMuted = sounds.toggleMusic();
    setMusicMuted(isMuted);
    if (!isMuted) {
      sounds.startMusic();
    }
  };

  const handleToggleFx = () => {
    sounds.playClick();
    const isMuted = sounds.toggleFx();
    setFxMuted(isMuted);
  };

  // Naviguer au niveau ciblé
  const handleSelectLevel = useCallback((idx: number) => {
    if (idx > unlockedIndex) return;
    sounds.playClick();
    setLevelIndex(idx);
  }, [unlockedIndex]);

  // Réinitialiser instantanément le niveau actuel (Reset garanti 100%)
  const handleResetLevel = useCallback(() => {
    sounds.playClick();
    setResetCount((c) => c + 1);
  }, []);

  // Passer au niveau suivant
  const handleNextLevel = useCallback(() => {
    const nextIdx = levelIndex + 1;
    if (nextIdx < levels.length) {
      setUnlockedIndex((curr) => Math.max(curr, nextIdx));
      setLevelIndex(nextIdx);
    } else {
      // Fin du jeu
      setLevelIndex(0);
    }
  }, [levelIndex]);

  // Exécuté à la réussite d'un niveau
  const handleLevelComplete = useCallback((starsCount: number) => {
    const nextIdx = levelIndex + 1;
    setUnlockedIndex((curr) => Math.max(curr, Math.min(nextIdx, levels.length - 1)));
    setBestStars((curr) => {
      const copy = [...curr];
      copy[levelIndex] = Math.max(copy[levelIndex], starsCount);
      return copy;
    });
  }, [levelIndex]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50 flex flex-col justify-between font-sans overflow-x-hidden selection:bg-emerald-500 selection:text-white">
      {/* Fond magique avec lueurs d'ambiance */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-slate-950" />
      <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-sky-500/10 via-emerald-500/5 to-transparent pointer-events-none" />

      {/* --- EN-TÊTE PRINCIPAL --- */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md">
        {/* Logo & Titre */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25 animate-pulse">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
              Coupe-Fil
            </h1>
            <p className="text-xs font-semibold text-emerald-400 tracking-wide">
              Créateur de l'app : Hylst - Geoffroy avec l'aide d'une IA
            </p>
          </div>
        </div>

        {/* Commandes Générales (Son, Musique, Plein Écran, Aide) */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Bouton Score Total */}
          <div className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-extrabold text-sm">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>{totalStars} / {levels.length * 3}</span>
          </div>

          {/* Bouton Musique */}
          <button
            onClick={handleToggleMusic}
            title={musicMuted ? "Activer la musique" : "Couper la musique"}
            className={`p-2.5 rounded-2xl border transition-all ${musicMuted ? 'bg-slate-800 text-slate-500 border-slate-700' : 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30 hover:bg-indigo-500/30'}`}
          >
            <Music className="w-5 h-5" />
          </button>

          {/* Bouton Sound FX */}
          <button
            onClick={handleToggleFx}
            title={fxMuted ? "Activer les bruitages" : "Couper les bruitages"}
            className={`p-2.5 rounded-2xl border transition-all ${fxMuted ? 'bg-slate-800 text-slate-500 border-slate-700' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/30'}`}
          >
            {fxMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          {/* Bouton Plein Écran */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? "Quitter le plein écran" : "Passer en mode plein écran"}
            className="p-2.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>

          {/* Bouton Aide */}
          <button
            onClick={() => { sounds.playClick(); setShowHelp(true); }}
            title="Comment jouer"
            className="p-2.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* --- SECTION DES NIVEAUX (PROGRESSION / SÉLECTEUR) --- */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-700">
          {levels.map((lvl, idx) => {
            const isUnlocked = idx <= unlockedIndex;
            const isSelected = idx === levelIndex;
            const stars = bestStars[idx];

            return (
              <button
                key={`lvl-selector-${idx}`}
                onClick={() => handleSelectLevel(idx)}
                disabled={!isUnlocked}
                title={lvl.name}
                className={`flex-shrink-0 flex items-center gap-2 px-4 py-3 rounded-2xl font-black text-sm transition-all duration-300 border ${isSelected ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/25 scale-105' : isUnlocked ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-slate-800 cursor-pointer' : 'bg-slate-950/40 text-slate-700 border-slate-900/50 cursor-not-allowed'}`}
              >
                <span>Niveau {idx + 1}</span>
                {isUnlocked && (
                  <div className="flex gap-0.5 ml-1">
                    {[1, 2, 3].map((sIdx) => (
                      <span key={`lvl-${idx}-s-${sIdx}`} className={`text-xs ${sIdx <= stars ? 'text-yellow-400' : 'text-slate-600'}`}>★</span>
                    ))}
                  </div>
                )}
                {!isUnlocked && <span className="text-xs text-slate-600">🔒</span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* --- ZONE PRINCIPALE DU PUZZLE --- */}
      <section className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-center">
        <GameBoard
          key={`game-board-${levelIndex}-${resetCount}`}
          level={levels[levelIndex]}
          levelIndex={levelIndex}
          totalLevels={levels.length}
          onNextLevel={handleNextLevel}
          onResetLevel={handleResetLevel}
          onSelectLevel={handleSelectLevel}
          unlockedIndex={unlockedIndex}
          bestStars={bestStars}
          onLevelComplete={handleLevelComplete}
        />
      </section>

      {/* --- PIED DE PAGE --- */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 py-6 text-center text-xs text-slate-500 border-t border-slate-900 flex flex-col sm:flex-row justify-between items-center gap-4">
        <p className="font-semibold tracking-wider text-slate-400">
          Créateur de l'app : <span className="text-emerald-400 font-extrabold">Hylst - Geoffroy avec l'aide d'une IA</span>
        </p>
        <p>Jeu de puzzle physique riche en action • 60 IPS Ultra-fluide</p>
      </footer>

      {/* --- MODAL D'AIDE (TUTORIEL) --- */}
      {showHelp && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-8 max-w-lg w-full shadow-2xl space-y-6 text-left animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-2xl font-black text-white flex items-center gap-2">
                <HelpCircle className="w-7 h-7 text-emerald-400" /> Comment Jouer ?
              </h3>
              <button
                onClick={() => setShowHelp(false)}
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 font-black flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
              <p className="flex items-start gap-3">
                <span className="text-xl">🔪</span>
                <span><strong>Tranchez les cordes :</strong> Glissez le pointeur (souris ou doigt) sur les cordes ou touchez-les directement pour les couper. Vous pouvez aussi utiliser les boutons en bas.</span>
              </p>
              <p className="flex items-start gap-3">
                <span className="text-xl">⭐</span>
                <span><strong>Collectionnez les étoiles :</strong> Ramassez les 3 étoiles d'or dans chaque niveau pour débloquer les scores parfaits.</span>
              </p>
              <p className="flex items-start gap-3">
                <span className="text-xl">🏆</span>
                <span><strong>Rejoignez le panier :</strong> Atterrissez dans le panier de victoire en bas à droite une fois que <em>toutes</em> les cordes sont coupées pour valider le niveau !</span>
              </p>
              <p className="flex items-start gap-3">
                <span className="text-xl">🚀</span>
                <span><strong>Lance-pierre et Impulsions (NOUVEAU) :</strong> Touchez et tirez la boule à tout moment pour la propulser comme avec un lance-pierre (ou utilisez les boutons Propulser en bas) pour lui redonner de l'élan ou modifier son oscillation !</span>
              </p>
              <p className="flex items-start gap-3">
                <span className="text-xl">⚙️</span>
                <span><strong>Attention aux obstacles :</strong> Utilisez les rebondisseurs violets et les portails magiques à votre avantage, mais évitez à tout prix les scies rotatives !</span>
              </p>
            </div>

            <button
              onClick={() => setShowHelp(false)}
              className="w-full py-3.5 rounded-2xl font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-lg shadow-emerald-500/25 transition active:scale-95"
            >
              Compris, à moi de jouer !
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
