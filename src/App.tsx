import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play, Pause, SkipForward, SkipBack, Volume2, VolumeX,
  RefreshCw, Trophy, Zap, Shield, Flame,
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight
} from 'lucide-react';

// ===== TYPES =====
type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
type Point = { x: number; y: number };

// ===== CONSTANTS =====
const DIFFICULTY_CONFIG = {
  EASY:   { grid: 15, speed: 150, color: '#39ff14', label: 'Easy',   icon: Shield },
  MEDIUM: { grid: 20, speed: 100, color: '#ffaa00', label: 'Medium', icon: Zap },
  HARD:   { grid: 25, speed: 60,  color: '#ff3366', label: 'Hard',   icon: Flame },
} as const;

const INITIAL_DIR: Point = { x: 0, y: -1 };

const TRACKS = [
  { id: 1, title: 'Cybernetic Horizon', artist: 'Synthwave', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Neon Pulse',         artist: 'Electro',   url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Digital Dreams',     artist: 'Chill',     url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const NEON_COLORS = ['#00ffff', '#ff00ff', '#39ff14', '#ff3366', '#ffaa00', '#7b68ee'];

// =============================================
// WEB AUDIO SOUND ENGINE — 8 Synthesized Sounds
// =============================================
class SoundEngine {
  private ctx: AudioContext | null = null;
  private ready = false;

  init() {
    if (this.ready && this.ctx?.state === 'running') return;
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.ready = true;
    } catch { /* Web Audio not supported */ }
  }

  private tone(
    freq: number, dur: number, type: OscillatorType = 'square',
    vol = 0.15, freqEnd?: number
  ) {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (freqEnd) osc.frequency.linearRampToValueAtTime(freqEnd, this.ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + dur);
  }

  /** Eat food — ascending 3-note chirp (600→900→1200 Hz) */
  eat() {
    this.tone(600, 0.08, 'square', 0.12);
    setTimeout(() => this.tone(900, 0.08, 'square', 0.12), 60);
    setTimeout(() => this.tone(1200, 0.12, 'sine', 0.1), 120);
  }

  /** Turn — subtle square-wave click (220 Hz) */
  turn() { this.tone(220, 0.04, 'square', 0.06); }

  /** Game Over — descending sawtooth buzz (440→220→110→55 Hz) */
  gameOver() {
    this.tone(440, 0.15, 'sawtooth', 0.15, 220);
    setTimeout(() => this.tone(220, 0.15, 'sawtooth', 0.15, 110), 150);
    setTimeout(() => this.tone(110, 0.3, 'sawtooth', 0.12, 55), 300);
  }

  /** Start Game — 4-note ascending fanfare (330→440→660→880 Hz) */
  start() {
    this.tone(330, 0.1, 'square', 0.1);
    setTimeout(() => this.tone(440, 0.1, 'square', 0.1), 100);
    setTimeout(() => this.tone(660, 0.15, 'square', 0.12), 200);
    setTimeout(() => this.tone(880, 0.2, 'sine', 0.1), 330);
  }

  /** Pause — descending sine beep (660→440 Hz) */
  pause() {
    this.tone(660, 0.08, 'sine', 0.08);
    setTimeout(() => this.tone(440, 0.12, 'sine', 0.06), 80);
  }

  /** Resume — ascending sine beep (440→660 Hz) */
  resume() {
    this.tone(440, 0.08, 'sine', 0.08);
    setTimeout(() => this.tone(660, 0.12, 'sine', 0.06), 80);
  }

  /** Wall Warp — rising sine whoosh (200→800 Hz) */
  warp() { this.tone(200, 0.12, 'sine', 0.08, 800); }

  /** Button Click — quick tick (800 Hz) */
  click() { this.tone(800, 0.03, 'square', 0.05); }

  /** New High Score — celebration arpeggio (C5→E5→G5→C6) */
  highScore() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.15, 'sine', 0.1), i * 120);
    });
  }
}

const sfx = new SoundEngine();

// =============================================
// FLOATING PARTICLES — 30 neon dots
// =============================================
function FloatingParticles() {
  const dots = useMemo(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 3 + 1,
      delay: `${Math.random() * 15}s`,
      dur: `${Math.random() * 10 + 10}s`,
      color: NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)],
    })), []
  );

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {dots.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: p.left,
            bottom: '-10px',
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            boxShadow: `0 0 ${p.size * 4}px ${p.color}`,
            animation: `floatParticle ${p.dur} ${p.delay} linear infinite`,
            opacity: 0,
          }}
        />
      ))}
    </div>
  );
}

// =============================================
// WAVEFORM VISUALIZER — 12 animated bars
// =============================================
function WaveformBars({ active }: { active: boolean }) {
  return (
    <div className="flex items-end gap-[2px] h-5">
      {Array.from({ length: 12 }, (_, i) => (
        <div
          key={i}
          className="w-[3px] rounded-full bg-gradient-to-t from-[#00ffff] to-[#ff00ff]"
          style={{
            height: active ? undefined : '4px',
            animation: active
              ? `waveBar ${0.5 + Math.random() * 0.7}s ${Math.random() * 0.5}s ease-in-out infinite`
              : 'none',
            minHeight: '4px',
          }}
        />
      ))}
    </div>
  );
}

// =============================================
// MAIN APP
// =============================================
export default function App() {
  // ----- Difficulty -----
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
  const { grid: GRID, speed: SPEED } = DIFFICULTY_CONFIG[difficulty];

  // ----- Game state -----
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [obstacles, setObstacles] = useState<Point[]>([]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [dead, setDead] = useState(false);
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  const [eatFlash, setEatFlash] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [touchDevice, setTouchDevice] = useState(false);

  // ----- Refs -----
  const dirQ = useRef<Point[]>([]);
  const lastDir = useRef<Point>(INITIAL_DIR);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevBest = useRef(0);

  // ----- Music -----
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  // === Init sound engine on first interaction ===
  useEffect(() => {
    const init = () => {
      sfx.init();
    };
    window.addEventListener('click', init);
    window.addEventListener('keydown', init);
    window.addEventListener('touchstart', init, { passive: true });
    return () => {
      window.removeEventListener('click', init);
      window.removeEventListener('keydown', init);
      window.removeEventListener('touchstart', init);
    };
  }, []);

  // === Detect touch device ===
  useEffect(() => {
    const check = () => setTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // === Elapsed timer ===
  useEffect(() => {
    if (running && !dead) {
      timerRef.current = setInterval(() => setElapsed(t => t + 1), 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [running, dead]);

  // === Load high score ===
  useEffect(() => {
    const v = parseInt(localStorage.getItem('neonSnakeBest') || '0', 10);
    if (v) { setBest(v); prevBest.current = v; }
  }, []);

  // === Save high score ===
  useEffect(() => {
    if (score > best) {
      setBest(score);
      localStorage.setItem('neonSnakeBest', score.toString());
      if (score > prevBest.current && prevBest.current > 0) sfx.highScore();
    }
  }, [score, best]);

  // === Reset snake position on difficulty change ===
  useEffect(() => {
    if (!running && !dead) {
      const c = Math.floor(GRID / 2);
      setSnake([{ x: c, y: c }]);
      setFood({ x: Math.floor(GRID / 4), y: Math.floor(GRID / 4) });
      setObstacles([]);
    }
  }, [GRID, running, dead]);

  // === Generate food ===
  const spawnFood = useCallback((body: Point[], obs: Point[] = obstacles) => {
    let f: Point;
    do {
      f = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (
      body.some(s => s.x === f.x && s.y === f.y) ||
      obs.some(o => o.x === f.x && o.y === f.y)
    );
    setFood(f);
  }, [GRID, obstacles]);

  // === Reset / Start ===
  const reset = useCallback(() => {
    const c = Math.floor(GRID / 2);
    const init = [{ x: c, y: c }];
    setSnake(init);
    dirQ.current = [];
    lastDir.current = INITIAL_DIR;
    setScore(0);
    setElapsed(0);
    setDead(false);
    setRunning(true);
    setStarted(true);
    setObstacles([]);
    prevBest.current = best;
    spawnFood(init, []);
    sfx.start();
  }, [GRID, spawnFood, best]);

  // === Move snake (game tick) ===
  const tick = useCallback(() => {
    if (dead || !running) return;

    setSnake(prev => {
      const head = prev[0];
      let dir = lastDir.current;
      if (dirQ.current.length > 0) dir = dirQ.current.shift()!;
      lastDir.current = dir;

      let nx = head.x + dir.x;
      let ny = head.y + dir.y;

      // Wall wrap-through
      let warped = false;
      if (nx < 0)      { nx = GRID - 1; warped = true; }
      else if (nx >= GRID) { nx = 0;       warped = true; }
      if (ny < 0)      { ny = GRID - 1; warped = true; }
      else if (ny >= GRID) { ny = 0;       warped = true; }
      if (warped) sfx.warp();

      const newHead: Point = { x: nx, y: ny };

      // Self-collision → game over
      if (prev.some(s => s.x === newHead.x && s.y === newHead.y)) {
        setDead(true);
        setRunning(false);
        sfx.gameOver();
        return prev;
      }

      // Obstacle collision → game over
      if (obstacles.some(o => o.x === newHead.x && o.y === newHead.y)) {
        setDead(true);
        setRunning(false);
        sfx.gameOver();
        return prev;
      }

      const next = [newHead, ...prev];

      // Ate food?
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setEatFlash(true);
        setTimeout(() => setEatFlash(false), 400);
        sfx.eat();
        
        let newObstacles = obstacles;
        // 1 new obstacle for every 4 segments
        const numExpectedObstacles = Math.floor(next.length / 4);
        if (obstacles.length < numExpectedObstacles) {
          let ox = 0, oy = 0;
          let valid = false;
          let attempts = 0;
          while (!valid && attempts < 50) {
            ox = Math.floor(Math.random() * GRID);
            oy = Math.floor(Math.random() * GRID);
            const hitSnake = next.some(s => s.x === ox && s.y === oy);
            const hitObs = newObstacles.some(o => o.x === ox && o.y === oy);
            // Must not spawn right in front of the snake's current path/head
            const tooClose = Math.abs(ox - newHead.x) <= 2 && Math.abs(oy - newHead.y) <= 2;
            if (!hitSnake && !hitObs && !tooClose) {
              valid = true;
            }
            attempts++;
          }
          if (valid) {
            newObstacles = [...obstacles, { x: ox, y: oy }];
            setObstacles(newObstacles);
          }
        }
        
        spawnFood(next, newObstacles);
      } else {
        next.pop();
      }

      return next;
    });
  }, [food, dead, running, spawnFood, GRID, obstacles]);

  // Keep tick ref current
  const tickRef = useRef(tick);
  useEffect(() => { tickRef.current = tick; }, [tick]);

  // Game loop
  useEffect(() => {
    const id = setInterval(() => tickRef.current(), SPEED);
    return () => clearInterval(id);
  }, [SPEED]);

  // === Direction handler ===
  const steer = useCallback((dir: Point) => {
    if (!running) return;
    const last = dirQ.current.length > 0
      ? dirQ.current[dirQ.current.length - 1]
      : lastDir.current;
    // Prevent 180° reversal
    if (dir.x !== 0 && dir.x === -last.x) return;
    if (dir.y !== 0 && dir.y === -last.y) return;
    if (dirQ.current.length < 3) {
      dirQ.current.push(dir);
      sfx.turn();
    }
  }, [running]);

  // === Swipe Gestures (Mobile) ===
  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;

    const onTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement).closest('button, .dpad-btn, .glass-card')) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      sfx.init();
    };

    const onTouchEnd = (e: TouchEvent) => {
      if ((e.target as HTMLElement).closest('button, .dpad-btn, .glass-card')) return;
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;

      const dx = touchEndX - touchStartX;
      const dy = touchEndY - touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (Math.max(absDx, absDy) > 30) {
        if (absDx > absDy) {
          if (dx > 0) steer({ x: 1, y: 0 }); // Right
          else steer({ x: -1, y: 0 }); // Left
        } else {
          if (dy > 0) steer({ x: 0, y: 1 }); // Down
          else steer({ x: 0, y: -1 }); // Up
        }
      } else if (started && !dead) {
        setRunning(prev => {
          if (prev) sfx.pause(); else sfx.resume();
          return !prev;
        });
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (running && !dead && !(e.target as HTMLElement).closest('.glass-card, button, .dpad-btn')) {
        e.preventDefault();
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [steer, running, dead, started]);

  // === Keyboard controls ===
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();

      // Space logic
      if (e.key === ' ') {
        if (dead) { reset(); return; }
        if (!started) { reset(); return; }
        setRunning(prev => {
          if (prev) sfx.pause(); else sfx.resume();
          return !prev;
        });
        return;
      }

      let d: Point | null = null;
      switch (e.key) {
        case 'ArrowUp':    case 'w': case 'W': d = { x: 0,  y: -1 }; break;
        case 'ArrowDown':  case 's': case 'S': d = { x: 0,  y: 1  }; break;
        case 'ArrowLeft':  case 'a': case 'A': d = { x: -1, y: 0  }; break;
        case 'ArrowRight': case 'd': case 'D': d = { x: 1,  y: 0  }; break;
      }
      if (d) steer(d);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, dead, started, reset, steer]);

  // === Music controls ===
  useEffect(() => {
    if (audioRef.current) {
      if (playing) audioRef.current.play().catch(() => {});
      else audioRef.current.pause();
    }
  }, [playing, trackIdx]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const upd = () => setProgress((a.currentTime / a.duration) * 100 || 0);
    a.addEventListener('timeupdate', upd);
    return () => a.removeEventListener('timeupdate', upd);
  }, []);

  const togglePlay = () => { setPlaying(!playing); sfx.click(); };
  const nextTrack  = () => { setTrackIdx(i => (i + 1) % TRACKS.length); setPlaying(true); sfx.click(); };
  const prevTrack  = () => { setTrackIdx(i => (i - 1 + TRACKS.length) % TRACKS.length); setPlaying(true); sfx.click(); };
  const toggleMute = () => {
    if (audioRef.current) { audioRef.current.muted = !muted; setMuted(!muted); sfx.click(); }
  };
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current?.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioRef.current.currentTime = pct * audioRef.current.duration;
    setProgress(pct * 100);
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  const headDir = lastDir.current;

  // =============================================
  // RENDER
  // =============================================
  return (
    <div className="crt-overlay min-h-screen bg-[#050505] text-white flex flex-col items-center justify-start p-6 md:p-8 lg:p-10 overflow-y-auto overflow-x-hidden relative">
      {/* Background layers */}
      <FloatingParticles />
      <div className="fixed inset-0 bg-grid-animated pointer-events-none z-0" />

      {/* Ambient glow orbs */}
      <div className="fixed top-[10%] left-[15%] w-[300px] h-[300px] bg-[#ff00ff]/8 rounded-full blur-[120px] pointer-events-none z-0 animate-orb-drift" />
      <div className="fixed bottom-[10%] right-[15%] w-[350px] h-[350px] bg-[#00ffff]/8 rounded-full blur-[120px] pointer-events-none z-0 animate-orb-drift" style={{ animationDelay: '-4s' }} />
      <div className="fixed top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#39ff14]/5 rounded-full blur-[150px] pointer-events-none z-0 animate-orb-drift" style={{ animationDelay: '-8s' }} />

      {/* ===== HEADER ===== */}
      <header className="mb-6 md:mb-8 text-center z-10 animate-slide-up mt-2 md:mt-4">
        <h1 className="font-orbitron text-5xl md:text-7xl lg:text-8xl font-black tracking-tight leading-none mb-3">
          <span
            className="text-transparent bg-clip-text bg-gradient-to-r from-[#00ffff] via-[#ff00ff] to-[#39ff14]"
            style={{ filter: 'drop-shadow(0 0 20px rgba(0,255,255,0.4)) drop-shadow(0 0 40px rgba(255,0,255,0.3))' }}
          >
            NEON SNAKE
          </span>
        </h1>
        <p className="font-orbitron text-[10px] md:text-xs tracking-[0.4em] text-neutral-500 uppercase mb-8 md:mb-10">
          Devour &bull; Grow &bull; Dominate
        </p>

        {/* Score cards */}
        <div className="flex items-stretch justify-center gap-6 md:gap-8 mb-8 md:mb-10">
          {/* Current Score */}
          <div className="relative group">
            <div className="absolute inset-0 bg-[#00ffff]/10 rounded-2xl blur-md group-hover:blur-lg transition-all" />
            <div className="relative min-w-[130px] md:min-w-[160px] px-7 md:px-10 py-4 md:py-5 rounded-2xl border border-[#00ffff]/20 bg-neutral-900/70 backdrop-blur-sm text-center">
              <div className="font-orbitron text-[10px] md:text-[11px] text-[#00ffff]/50 tracking-[0.2em] mb-2 uppercase">Score</div>
              <div className="font-orbitron text-3xl md:text-4xl lg:text-5xl font-black text-[#00ffff] animate-text-glow leading-none">
                {score}
              </div>
            </div>
          </div>
          {/* Best Score */}
          <div className="relative group">
            <div className="absolute inset-0 bg-[#ff00ff]/10 rounded-2xl blur-md group-hover:blur-lg transition-all" />
            <div className="relative min-w-[130px] md:min-w-[160px] px-7 md:px-10 py-4 md:py-5 rounded-2xl border border-[#ff00ff]/20 bg-neutral-900/70 backdrop-blur-sm text-center">
              <div className="font-orbitron text-[10px] md:text-[11px] text-[#ff00ff]/50 tracking-[0.2em] mb-2 uppercase flex items-center justify-center gap-1.5">
                <Trophy size={11} /> Best
              </div>
              <div className="font-orbitron text-3xl md:text-4xl lg:text-5xl font-black text-[#ff00ff] animate-text-glow leading-none">
                {best}
              </div>
            </div>
          </div>
        </div>

        {/* Difficulty selector */}
        <div className="flex gap-3 md:gap-4 justify-center">
          {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map(d => {
            const cfg = DIFFICULTY_CONFIG[d];
            const Icon = cfg.icon;
            const active = difficulty === d;
            return (
              <button
                key={d}
                onClick={() => { if (!running) { setDifficulty(d); sfx.click(); } }}
                disabled={running}
                className={`flex items-center gap-2 px-5 md:px-6 py-2.5 md:py-3 rounded-full text-xs md:text-sm font-bold tracking-wider transition-all duration-300 ${
                  active ? 'text-black' : 'border text-neutral-500 hover:text-white hover:border-opacity-60'
                } ${running ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                style={active
                  ? { background: cfg.color, boxShadow: `0 0 14px ${cfg.color}, 0 0 28px ${cfg.color}30` }
                  : { borderColor: `${cfg.color}30` }
                }
              >
                <Icon size={14} />
                <span className="font-orbitron">{d}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* ===== GAME BOARD ===== */}
      <div className="relative z-10">
        <div
          className="relative grid rounded-2xl overflow-hidden transition-all duration-500 animate-border-glow"
          style={{
            gridTemplateColumns: `repeat(${GRID}, minmax(0, 1fr))`,
            width: 'min(80vw, 500px)',
            height: 'min(80vw, 500px)',
            background: 'linear-gradient(145deg, #0a0a0a 0%, #080810 100%)',
            border: '2px solid',
          }}
        >
          {/* Grid lines overlay */}
          <div
            className="absolute inset-0 game-grid-overlay pointer-events-none z-[1]"
            style={{ backgroundSize: `${100 / GRID}% ${100 / GRID}%` }}
          />

          {/* Eat flash effect */}
          {eatFlash && (
            <div
              className="absolute inset-0 z-[3] pointer-events-none rounded-xl"
              style={{
                background: 'radial-gradient(circle at center, rgba(0,255,255,0.2) 0%, transparent 70%)',
                animation: 'eatFlash 0.4s ease-out forwards',
              }}
            />
          )}

          {/* Board cells */}
          {Array.from({ length: GRID * GRID }).map((_, i) => {
            const x = i % GRID;
            const y = Math.floor(i / GRID);
            const si = snake.findIndex(s => s.x === x && s.y === y);
            const isSnake = si !== -1;
            const isHead = si === 0;
            const isFood = food.x === x && food.y === y;
            const isObstacle = obstacles.some(o => o.x === x && o.y === y);
            const bodyAlpha = isSnake && !isHead ? Math.max(0.3, 1 - (si / snake.length) * 0.7) : 1;

            return (
              <div key={i} className="relative z-[2]" style={{ aspectRatio: '1' }}>
                {/* Obstacle */}
                {isObstacle && (
                  <div
                    className="absolute inset-[2px] rounded-sm bg-[#ff3366]/80 flex items-center justify-center animate-pulse"
                    style={{
                      boxShadow: '0 0 10px rgba(255,51,102,0.5)',
                      border: '1px solid #ff3366',
                    }}
                  >
                    <div className="w-1.5 h-1.5 bg-[#ff3366] rounded-full animate-ping" />
                  </div>
                )}
                {/* Snake head with directional eyes */}
                {isHead && (
                  <div
                    className="absolute inset-[1px] rounded-sm flex items-center justify-center animate-snake-head"
                  >
                    <div
                      className="flex gap-[2px]"
                      style={{
                        transform:
                          headDir.x === 1  ? 'rotate(90deg)'  :
                          headDir.x === -1 ? 'rotate(-90deg)' :
                          headDir.y === 1  ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    >
                      <div className="w-[3px] h-[3px] rounded-full bg-black" />
                      <div className="w-[3px] h-[3px] rounded-full bg-black" />
                    </div>
                  </div>
                )}
                {/* Snake body — opacity fades from head to tail */}
                {isSnake && !isHead && (
                  <div
                    className="absolute inset-[1px] rounded-sm animate-snake-glow"
                    style={{
                      opacity: bodyAlpha,
                    }}
                  />
                )}
                {/* Food — radial gradient + breathing pulse */}
                {isFood && (
                  <div
                    className="absolute inset-[15%] rounded-full animate-breathe"
                    style={{
                      background: 'radial-gradient(circle, #00ffff 0%, #0088ff 100%)',
                      boxShadow: '0 0 10px #00ffff, 0 0 20px #00ffff80, 0 0 30px #00ffff40',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* ===== START OVERLAY ===== */}
        {!running && !dead && !started && (
          <div 
            className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center backdrop-blur-lg rounded-2xl z-20 cursor-pointer"
            onClick={reset}
          >
            <div className="text-center animate-slide-up">
              <div
                className="w-20 h-20 mx-auto mb-6 rounded-full border-2 border-[#39ff14] flex items-center justify-center animate-pulse-glow"
                style={{ color: '#39ff14' }}
              >
                <Play size={32} className="ml-1" />
              </div>
              <h2
                className="font-orbitron text-3xl md:text-4xl font-bold text-[#39ff14] mb-3 tracking-wider"
                style={{ textShadow: '0 0 10px #39ff14, 0 0 20px #39ff1440' }}
              >
                READY?
              </h2>
              <p className="text-neutral-500 text-sm mb-6 font-orbitron tracking-wide">
                No walls — pass through freely!
              </p>
              <button
                onClick={reset}
                className="px-12 py-4 border-2 border-[#39ff14] text-[#39ff14] font-orbitron font-bold text-sm rounded-xl hover:bg-[#39ff14]/15 hover:shadow-[0_0_24px_#39ff14] transition-all duration-300 cursor-pointer tracking-widest"
              >
                START GAME
              </button>
              <div className="flex items-center justify-center gap-2 mt-6">
                <span className="key-badge">{touchDevice ? 'TAP' : 'SPACE'}</span>
                <span className="text-neutral-600 text-xs font-orbitron tracking-wide">to start</span>
              </div>
            </div>
          </div>
        )}

        {/* ===== GAME OVER OVERLAY ===== */}
        {dead && (
          <div 
            className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center backdrop-blur-lg rounded-2xl z-20 cursor-pointer"
            onClick={reset}
          >
            <div className="text-center animate-slide-up">
              <h2
                className="font-orbitron text-4xl md:text-5xl font-black text-[#ff3366] mb-3 tracking-wider"
                style={{
                  textShadow: '0 0 10px #ff3366, 0 0 30px #ff336680',
                  animation: 'glitch 0.5s ease-in-out 3',
                }}
              >
                GAME OVER
              </h2>

              {score >= best && score > 0 && (
                <div
                  className="font-orbitron text-sm text-[#39ff14] font-bold mt-1 mb-2 animate-pulse tracking-widest"
                  style={{ textShadow: '0 0 8px #39ff14' }}
                >
                  ★ NEW HIGH SCORE ★
                </div>
              )}

              {/* Stats breakdown */}
              <div className="grid grid-cols-3 gap-3 mt-6 mb-8">
                <div className="px-4 py-4 rounded-xl bg-neutral-900/80 border border-neutral-800/80">
                  <div className="text-[9px] text-neutral-500 font-orbitron tracking-[0.2em] mb-2 uppercase">Score</div>
                  <div className="font-orbitron text-2xl font-bold text-[#00ffff] leading-none">{score}</div>
                </div>
                <div className="px-4 py-4 rounded-xl bg-neutral-900/80 border border-neutral-800/80">
                  <div className="text-[9px] text-neutral-500 font-orbitron tracking-[0.2em] mb-2 uppercase">Length</div>
                  <div className="font-orbitron text-2xl font-bold text-[#ff00ff] leading-none">{snake.length}</div>
                </div>
                <div className="px-4 py-4 rounded-xl bg-neutral-900/80 border border-neutral-800/80">
                  <div className="text-[9px] text-neutral-500 font-orbitron tracking-[0.2em] mb-2 uppercase">Time</div>
                  <div className="font-orbitron text-2xl font-bold text-[#39ff14] leading-none">{fmtTime(elapsed)}</div>
                </div>
              </div>

              <button
                onClick={reset}
                className="flex items-center gap-2.5 mx-auto px-10 py-3.5 border-2 border-[#00ffff] text-[#00ffff] font-orbitron font-bold text-sm rounded-xl hover:bg-[#00ffff]/15 hover:shadow-[0_0_24px_#00ffff] transition-all duration-300 cursor-pointer tracking-widest"
              >
                <RefreshCw size={18} /> PLAY AGAIN
              </button>
              <div className="flex items-center justify-center gap-2 mt-5">
                <span className="key-badge">{touchDevice ? 'TAP' : 'SPACE'}</span>
                <span className="text-neutral-600 text-xs font-orbitron tracking-wide">to restart</span>
              </div>
            </div>
          </div>
        )}

        {/* ===== PAUSED OVERLAY ===== */}
        {!running && !dead && started && (
          <div 
            className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center backdrop-blur-lg rounded-2xl z-20 cursor-pointer"
            onClick={() => { setRunning(true); sfx.resume(); }}
          >
            <div className="text-center">
              <h2
                className="font-orbitron text-3xl md:text-4xl font-black text-[#ffaa00] tracking-[0.25em] animate-text-glow"
                style={{ color: '#ffaa00', textShadow: '0 0 15px #ffaa00, 0 0 30px #ffaa0060' }}
              >
                PAUSED
              </h2>
              <div className="flex items-center justify-center gap-2 mt-5">
                <span className="key-badge">{touchDevice ? 'TAP' : 'SPACE'}</span>
                <span className="text-neutral-600 text-xs font-orbitron tracking-wide">to resume</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===== STATUS BAR (under game board) ===== */}
      {started && (
        <div className="flex items-center justify-center gap-6 md:gap-10 mt-4 z-10">
          <div className="flex items-center gap-2">
            <span className="font-orbitron text-[10px] text-neutral-600 tracking-widest uppercase">Length</span>
            <span className="font-orbitron text-sm font-bold text-[#39ff14]">{snake.length}</span>
          </div>
          <div className="w-px h-4 bg-neutral-800" />
          <div className="flex items-center gap-2">
            <span className="font-orbitron text-[10px] text-neutral-600 tracking-widest uppercase">Time</span>
            <span className="font-orbitron text-sm font-bold text-[#ffaa00]">{fmtTime(elapsed)}</span>
          </div>
          <div className="w-px h-4 bg-neutral-800" />
          <div className="flex items-center gap-2">
            <span className="font-orbitron text-[10px] text-neutral-600 tracking-widest uppercase">Mode</span>
            <span className="font-orbitron text-sm font-bold" style={{ color: DIFFICULTY_CONFIG[difficulty].color }}>{DIFFICULTY_CONFIG[difficulty].label}</span>
          </div>
        </div>
      )}

      {/* ===== MOBILE D-PAD ===== */}
      {touchDevice && (
        <div className="mt-6 z-10 select-none">
          <div className="grid grid-cols-3 gap-1.5 w-[190px] mx-auto">
            <div />
            <button
              className="dpad-btn"
              onTouchStart={e => {
                e.preventDefault();
                if (!running && !dead && !started) reset();
                else if (dead) reset();
                else steer({ x: 0, y: -1 });
              }}
            >
              <ChevronUp size={24} />
            </button>
            <div />
            <button className="dpad-btn" onTouchStart={e => { e.preventDefault(); steer({ x: -1, y: 0 }); }}>
              <ChevronLeft size={24} />
            </button>
            <div
              className="dpad-btn !bg-[#39ff14]/5 !border-[#39ff14]/15 !text-[#39ff14]/40 text-[10px] font-orbitron font-bold"
              onTouchStart={e => {
                e.preventDefault();
                if (!running && !dead && started) { setRunning(true); sfx.resume(); }
                else if (running) { setRunning(false); sfx.pause(); }
              }}
            >
              ||
            </div>
            <button className="dpad-btn" onTouchStart={e => { e.preventDefault(); steer({ x: 1, y: 0 }); }}>
              <ChevronRight size={24} />
            </button>
            <div />
            <button className="dpad-btn" onTouchStart={e => { e.preventDefault(); steer({ x: 0, y: 1 }); }}>
              <ChevronDown size={24} />
            </button>
            <div />
          </div>
        </div>
      )}

      {/* ===== MUSIC PLAYER ===== */}
      <div className="mt-8 md:mt-10 w-full max-w-[520px] z-10 animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <div className="glass-card relative overflow-hidden">
          {/* Glowing reflections */}
          <div className="absolute -top-16 -right-16 w-32 h-32 bg-[#ff00ff]/8 rounded-full blur-[50px] pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-[#00ffff]/8 rounded-full blur-[50px] pointer-events-none" />

          <div className="relative z-10 p-5 md:p-6">
            {/* Track info row: vinyl + info + controls + mute */}
            <div className="flex items-center gap-4">
              {/* Spinning vinyl disc */}
              <div
                className={`relative w-12 h-12 rounded-full flex-shrink-0 ${playing ? 'animate-spin-disc' : ''}`}
                style={{
                  background: 'conic-gradient(from 0deg, #111, #222, #111, #222, #111)',
                  boxShadow: '0 0 8px rgba(0,0,0,0.5)',
                }}
              >
                <div
                  className="absolute inset-[30%] rounded-full"
                  style={{
                    background: playing ? 'linear-gradient(135deg, #00ffff, #ff00ff)' : '#333',
                    boxShadow: playing ? '0 0 6px rgba(0,255,255,0.4)' : 'none',
                  }}
                />
                <div className="absolute inset-[42%] rounded-full bg-[#111]" />
              </div>

              {/* Track info */}
              <div className="flex-1 min-w-0">
                <h3
                  className="font-orbitron text-xs md:text-sm font-bold text-[#00ffff] truncate tracking-wide"
                  style={{ textShadow: '0 0 6px rgba(0,255,255,0.4)' }}
                >
                  {TRACKS[trackIdx].title}
                </h3>
                <p className="text-[11px] text-[#ff00ff]/60 font-medium tracking-wider mt-0.5 truncate">
                  {TRACKS[trackIdx].artist}
                </p>
              </div>

              {/* Playback controls — inline */}
              <div className="flex items-center gap-4 flex-shrink-0">
                <button
                  onClick={prevTrack}
                  className="text-neutral-500 hover:text-[#ff00ff] hover:drop-shadow-[0_0_8px_#ff00ff] transition-all transform hover:scale-110 active:scale-90 cursor-pointer"
                >
                  <SkipBack size={18} />
                </button>
                <button
                  onClick={togglePlay}
                  className="w-11 h-11 flex items-center justify-center rounded-full transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
                  style={{
                    background: 'linear-gradient(135deg, rgba(57,255,20,0.1), rgba(57,255,20,0.05))',
                    border: '1.5px solid #39ff14',
                    color: '#39ff14',
                    boxShadow: '0 0 10px rgba(57,255,20,0.15), inset 0 0 8px rgba(57,255,20,0.05)',
                  }}
                >
                  {playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                </button>
                <button
                  onClick={nextTrack}
                  className="text-neutral-500 hover:text-[#ff00ff] hover:drop-shadow-[0_0_8px_#ff00ff] transition-all transform hover:scale-110 active:scale-90 cursor-pointer"
                >
                  <SkipForward size={18} />
                </button>
              </div>

              {/* Mute */}
              <button
                onClick={toggleMute}
                className={`p-2.5 rounded-full transition-all cursor-pointer flex-shrink-0 ${
                  muted ? 'bg-neutral-800/60 text-neutral-600' : 'bg-[#00ffff]/6 text-[#00ffff]/70'
                }`}
                style={!muted ? { boxShadow: '0 0 6px rgba(0,255,255,0.1)' } : {}}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            </div>

            {/* Seekable progress bar + waveform */}
            <div className="mt-4 flex items-center gap-3">
              <WaveformBars active={playing} />
              <div className="flex-1 group cursor-pointer" onClick={handleSeek}>
                <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden relative">
                  <div
                    className="h-full rounded-full transition-all duration-100 relative"
                    style={{
                      width: `${progress}%`,
                      background: 'linear-gradient(90deg, #00ffff, #ff00ff)',
                      boxShadow: '0 0 4px rgba(0,255,255,0.3)',
                    }}
                  >
                    <div
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ boxShadow: '0 0 6px rgba(255,255,255,0.5)' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <audio ref={audioRef} src={TRACKS[trackIdx].url} onEnded={nextTrack} />

      {/* ===== FOOTER — keyboard hints ===== */}
      {!touchDevice && (
        <footer className="mt-6 md:mt-8 mb-6 z-10 text-center animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <div className="flex items-center justify-center gap-4 text-neutral-600 text-[11px]">
            <div className="flex items-center gap-1">
              <span className="key-badge">W</span>
              <span className="key-badge">A</span>
              <span className="key-badge">S</span>
              <span className="key-badge">D</span>
              <span className="text-neutral-700 mx-1.5 font-orbitron text-[9px]">or</span>
              <span className="key-badge">↑</span>
              <span className="key-badge">←</span>
              <span className="key-badge">↓</span>
              <span className="key-badge">→</span>
            </div>
            <span className="text-neutral-800">│</span>
            <div className="flex items-center gap-1.5">
              <span className="key-badge">SPACE</span>
              <span className="font-orbitron text-[9px] tracking-wider text-neutral-600">pause</span>
            </div>
          </div>
          <p className="text-neutral-700/50 text-[9px] mt-3 font-orbitron tracking-[0.25em]">
            WALLS ARE PORTALS — PASS THROUGH FREELY
          </p>
        </footer>
      )}
    </div>
  );
}
