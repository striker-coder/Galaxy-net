import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flag, RotateCcw} from 'lucide-react';

type GameTab = '2048' | 'snake' | 'mines';

export function VoidArcade() {
  const [activeGame, setActiveGame] = useState<GameTab>('2048');

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-4 border-b border-[var(--void-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--void-text)] sm:text-3xl">
              Void Arcade
            </h1>
            <p className="mt-1.5 text-sm text-[var(--void-muted)]">
              Built-in offline mini-games with local high-score persistence.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] p-1">
            <button
              type="button"
              onClick={() => setActiveGame('2048')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeGame === '2048'
                  ? 'bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
                  : 'text-[var(--void-muted)] hover:text-[var(--void-text)]'
              }`}
            >
              Void 2048
            </button>
            <button
              type="button"
              onClick={() => setActiveGame('snake')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeGame === 'snake'
                  ? 'bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
                  : 'text-[var(--void-muted)] hover:text-[var(--void-text)]'
              }`}
            >
              Orbit Snake
            </button>
            <button
              type="button"
              onClick={() => setActiveGame('mines')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeGame === 'mines'
                  ? 'bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
                  : 'text-[var(--void-muted)] hover:text-[var(--void-text)]'
              }`}
            >
              Nebula Mines
            </button>
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          {activeGame === '2048' && <Game2048 />}
          {activeGame === 'snake' && <OrbitSnake />}
          {activeGame === 'mines' && <NebulaMines />}
        </div>
      </div>
    </div>
  );
}

/* -------------------- VOID 2048 -------------------- */
type Grid2048 = number[][];

function createEmptyGrid(): Grid2048 {
  return Array.from({length: 4}, () => [0, 0, 0, 0]);
}

function addRandomTile(grid: Grid2048): Grid2048 {
  const next = grid.map((row) => [...row]);
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (next[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return next;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRowLeft(row: number[]): {row: number[]; gained: number} {
  const nonZero = row.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i += 1) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i += 1;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return {row: merged, gained};
}

function rotateCW(grid: Grid2048): Grid2048 {
  const res = createEmptyGrid();
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      res[c][3 - r] = grid[r][c];
    }
  }
  return res;
}

function moveGrid(grid: Grid2048, dir: 'left' | 'right' | 'up' | 'down'): {grid: Grid2048; moved: boolean; gained: number} {
  let working = grid.map((r) => [...r]);
  const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
  for (let i = 0; i < rotations; i += 1) working = rotateCW(working);

  let gained = 0;
  let moved = false;
  const slid = working.map((row) => {
    const res = slideRowLeft(row);
    gained += res.gained;
    if (res.row.some((v, idx) => v !== row[idx])) moved = true;
    return res.row;
  });

  let restored = slid;
  for (let i = 0; i < (4 - rotations) % 4; i += 1) restored = rotateCW(restored);

  return {grid: restored, moved, gained};
}

function hasAnyMoves(grid: Grid2048): boolean {
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (grid[r][c] === 0) return true;
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
    }
  }
  return false;
}

const TILE_STYLES: Record<number, string> = {
  0: 'bg-[var(--void-elevated)] text-transparent',
  2: 'bg-[#1c1f2b] text-[#e4e7f2]',
  4: 'bg-[#252938] text-[#f4f5f8]',
  8: 'bg-[#3c2d73] text-white',
  16: 'bg-[#5137a6] text-white',
  32: 'bg-[#6845db] text-white',
  64: 'bg-[#7c5cff] text-white',
  128: 'bg-[#2563eb] text-white',
  256: 'bg-[#1d4ed8] text-white',
  512: 'bg-[#0891b2] text-white',
  1024: 'bg-[#059669] text-white',
  2048: 'bg-[#d97706] text-white',
};

function Game2048() {
  const [grid, setGrid] = useState<Grid2048>(() => addRandomTile(addRandomTile(createEmptyGrid())));
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('void_2048_best') || '0'));
  const [gameOver, setGameOver] = useState(false);

  const resetGame = useCallback(() => {
    setGrid(addRandomTile(addRandomTile(createEmptyGrid())));
    setScore(0);
    setGameOver(false);
  }, []);

  const performMove = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (gameOver) return;
      setGrid((prev) => {
        const res = moveGrid(prev, dir);
        if (!res.moved) return prev;
        const nextGrid = addRandomTile(res.grid);
        setScore((s) => {
          const updated = s + res.gained;
          if (updated > best) {
            setBest(updated);
            localStorage.setItem('void_2048_best', String(updated));
          }
          return updated;
        });
        if (!hasAnyMoves(nextGrid)) setGameOver(true);
        return nextGrid;
      });
    },
    [best, gameOver],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const map: Record<string, 'left' | 'right' | 'up' | 'down'> = {
        ArrowLeft: 'left',
        a: 'left',
        ArrowRight: 'right',
        d: 'right',
        ArrowUp: 'up',
        w: 'up',
        ArrowDown: 'down',
        s: 'down',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        performMove(dir);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [performMove]);

  return (
    <div className="w-full max-w-md rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--void-text)]">Void 2048</h2>
          <p className="text-xs text-[var(--void-muted)]">Use arrow keys or WASD to merge tiles.</p>
        </div>
        <button
          type="button"
          onClick={resetGame}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--void-text)] hover:bg-[var(--void-hover)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>New Game</span>
        </button>
      </div>

      <div className="mb-4 flex items-center gap-6 border-b border-[var(--void-border)] pb-3 text-xs">
        <div>
          <span className="text-[var(--void-subtle)]">Score </span>
          <span className="font-mono font-semibold text-[var(--void-text)] tabular-nums">{score}</span>
        </div>
        <div>
          <span className="text-[var(--void-subtle)]">Best </span>
          <span className="font-mono font-semibold text-[var(--void-text)] tabular-nums">{best}</span>
        </div>
      </div>

      <div className="relative grid grid-cols-4 gap-2.5 rounded-xl bg-[var(--void-bg)] p-2.5">
        {grid.flat().map((val, idx) => (
          <div
            key={idx}
            className={`flex aspect-square items-center justify-center rounded-lg font-display text-xl font-bold tabular-nums transition-colors ${
              TILE_STYLES[val] || 'bg-[#7c5cff] text-white'
            }`}
          >
            {val > 0 ? val : ''}
          </div>
        ))}
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/80 p-4 text-center">
            <p className="font-display text-lg font-semibold text-white">No Moves Remaining</p>
            <p className="mt-1 font-mono text-xs text-[var(--void-muted)] tabular-nums">Final Score: {score}</p>
            <button
              type="button"
              onClick={resetGame}
              className="mt-4 rounded-lg bg-[var(--void-accent)] px-4 py-2 text-xs font-semibold text-[var(--void-accent-ink)]"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-center gap-2 sm:hidden">
        <button type="button" onClick={() => performMove('left')} aria-label="Move left" className="rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] p-2.5 text-[var(--void-text)]"><ArrowLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => performMove('up')} aria-label="Move up" className="rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] p-2.5 text-[var(--void-text)]"><ArrowUp className="h-4 w-4" /></button>
        <button type="button" onClick={() => performMove('down')} aria-label="Move down" className="rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] p-2.5 text-[var(--void-text)]"><ArrowDown className="h-4 w-4" /></button>
        <button type="button" onClick={() => performMove('right')} aria-label="Move right" className="rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] p-2.5 text-[var(--void-text)]"><ArrowRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/* -------------------- ORBIT SNAKE -------------------- */
interface Point {
  x: number;
  y: number;
}

function OrbitSnake() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('void_snake_best') || '0'));
  const [isOver, setIsOver] = useState(false);
  const dirRef = useRef<Point>({x: 1, y: 0});
  const nextDirRef = useRef<Point>({x: 1, y: 0});
  const snakeRef = useRef<Point[]>([
    {x: 8, y: 10},
    {x: 7, y: 10},
    {x: 6, y: 10},
  ]);
  const foodRef = useRef<Point>({x: 14, y: 10});
  const scoreRef = useRef(0);
  const overRef = useRef(false);

  const GRID_SIZE = 20;

  const spawnFood = (snake: Point[]): Point => {
    while (true) {
      const candidate = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!snake.some((s) => s.x === candidate.x && s.y === candidate.y)) return candidate;
    }
  };

  const resetSnake = useCallback(() => {
    const init = [
      {x: 8, y: 10},
      {x: 7, y: 10},
      {x: 6, y: 10},
    ];
    snakeRef.current = init;
    dirRef.current = {x: 1, y: 0};
    nextDirRef.current = {x: 1, y: 0};
    foodRef.current = spawnFood(init);
    scoreRef.current = 0;
    overRef.current = false;
    setScore(0);
    setIsOver(false);
  }, []);

  const setDirection = useCallback((dx: number, dy: number) => {
    const cur = dirRef.current;
    if (cur.x + dx === 0 && cur.y + dy === 0) return;
    nextDirRef.current = {x: dx, y: dy};
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setDirection(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        setDirection(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        setDirection(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        setDirection(1, 0);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [setDirection]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (!overRef.current) {
        dirRef.current = nextDirRef.current;
        const head = snakeRef.current[0];
        const nextHead = {x: head.x + dirRef.current.x, y: head.y + dirRef.current.y};

        const hitWall =
          nextHead.x < 0 || nextHead.x >= GRID_SIZE || nextHead.y < 0 || nextHead.y >= GRID_SIZE;
        const hitSelf = snakeRef.current.some((s) => s.x === nextHead.x && s.y === nextHead.y);

        if (hitWall || hitSelf) {
          overRef.current = true;
          setIsOver(true);
        } else {
          const nextSnake = [nextHead, ...snakeRef.current];
          if (nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y) {
            scoreRef.current += 10;
            setScore(scoreRef.current);
            setBest((prev) => {
              if (scoreRef.current > prev) {
                localStorage.setItem('void_snake_best', String(scoreRef.current));
                return scoreRef.current;
              }
              return prev;
            });
            foodRef.current = spawnFood(nextSnake);
          } else {
            nextSnake.pop();
          }
          snakeRef.current = nextSnake;
        }
      }

      const cell = canvas.width / GRID_SIZE;
      ctx.fillStyle = '#07070A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID_SIZE; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cell);
        ctx.lineTo(canvas.width, i * cell);
        ctx.stroke();
      }

      // Draw food
      ctx.fillStyle = '#F4F5F8';
      ctx.beginPath();
      ctx.arc(
        foodRef.current.x * cell + cell / 2,
        foodRef.current.y * cell + cell / 2,
        cell * 0.34,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // Draw snake
      snakeRef.current.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#7C5CFF' : 'rgba(124, 92, 255, 0.65)';
        ctx.fillRect(seg.x * cell + 2, seg.y * cell + 2, cell - 4, cell - 4);
      });
    }, 115);

    return () => window.clearInterval(tick);
  }, []);

  return (
    <div className="w-full max-w-md rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--void-text)]">Orbit Snake</h2>
          <p className="text-xs text-[var(--void-muted)]">Arrow keys or WASD to steer.</p>
        </div>
        <button
          type="button"
          onClick={resetSnake}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--void-text)] hover:bg-[var(--void-hover)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restart</span>
        </button>
      </div>

      <div className="mb-4 flex items-center gap-6 border-b border-[var(--void-border)] pb-3 text-xs">
        <div>
          <span className="text-[var(--void-subtle)]">Score </span>
          <span className="font-mono font-semibold text-[var(--void-text)] tabular-nums">{score}</span>
        </div>
        <div>
          <span className="text-[var(--void-subtle)]">Best </span>
          <span className="font-mono font-semibold text-[var(--void-text)] tabular-nums">{best}</span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-[var(--void-border)]">
        <canvas ref={canvasRef} width={360} height={360} className="block h-auto w-full" />
        {isOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-4 text-center">
            <p className="font-display text-lg font-semibold text-white">Run Ended</p>
            <p className="mt-1 font-mono text-xs text-[var(--void-muted)] tabular-nums">Score: {score}</p>
            <button
              type="button"
              onClick={resetSnake}
              className="mt-4 rounded-lg bg-[var(--void-accent)] px-4 py-2 text-xs font-semibold text-[var(--void-accent-ink)]"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------- NEBULA MINES -------------------- */
interface MineCell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

const MINE_ROWS = 9;
const MINE_COLS = 9;
const MINE_TOTAL = 10;

function createMineBoard(): MineCell[][] {
  const board: MineCell[][] = Array.from({length: MINE_ROWS}, () =>
    Array.from({length: MINE_COLS}, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    })),
  );

  let placed = 0;
  while (placed < MINE_TOTAL) {
    const r = Math.floor(Math.random() * MINE_ROWS);
    const c = Math.floor(Math.random() * MINE_COLS);
    if (!board[r][c].mine) {
      board[r][c].mine = true;
      placed += 1;
    }
  }

  for (let r = 0; r < MINE_ROWS; r += 1) {
    for (let c = 0; c < MINE_COLS; c += 1) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < MINE_ROWS && nc >= 0 && nc < MINE_COLS && board[nr][nc].mine) {
            count += 1;
          }
        }
      }
      board[r][c].adjacent = count;
    }
  }
  return board;
}

function NebulaMines() {
  const [board, setBoard] = useState<MineCell[][]>(() => createMineBoard());
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const resetBoard = () => {
    setBoard(createMineBoard());
    setStatus('playing');
  };

  const revealCell = (r: number, c: number) => {
    if (status !== 'playing') return;

    setBoard((prev) => {
      const next = prev.map((row) => row.map((cell) => ({...cell})));
      const target = next[r][c];
      if (target.revealed) return prev;

      if (flagMode) {
        target.flagged = !target.flagged;
        return next;
      }

      if (target.flagged) return prev;

      if (target.mine) {
        for (const row of next) {
          for (const cell of row) {
            if (cell.mine) cell.revealed = true;
          }
        }
        setStatus('lost');
        return next;
      }

      const queue: [number, number][] = [[r, c]];
      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        const cell = next[cr][cc];
        if (cell.revealed || cell.flagged) continue;
        cell.revealed = true;
        if (cell.adjacent === 0) {
          for (let dr = -1; dr <= 1; dr += 1) {
            for (let dc = -1; dc <= 1; dc += 1) {
              const nr = cr + dr;
              const nc = cc + dc;
              if (nr >= 0 && nr < MINE_ROWS && nc >= 0 && nc < MINE_COLS && !next[nr][nc].revealed) {
                queue.push([nr, nc]);
              }
            }
          }
        }
      }

      const remainingSafe = next.flat().filter((cell) => !cell.mine && !cell.revealed).length;
      if (remainingSafe === 0) setStatus('won');
      return next;
    });
  };

  const flagCount = board.flat().filter((c) => c.flagged).length;

  return (
    <div className="w-full max-w-md rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--void-text)]">Nebula Mines</h2>
          <p className="text-xs text-[var(--void-muted)]">Clear all safe sectors without triggering a mine.</p>
        </div>
        <button
          type="button"
          onClick={resetBoard}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--void-text)] hover:bg-[var(--void-hover)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="mb-4 flex items-center justify-between border-b border-[var(--void-border)] pb-3 text-xs">
        <div className="flex items-center gap-4">
          <span>
            <span className="text-[var(--void-subtle)]">Mines </span>
            <span className="font-mono font-semibold text-[var(--void-text)] tabular-nums">
              {MINE_TOTAL - flagCount}
            </span>
          </span>
          {status !== 'playing' && (
            <span className={status === 'won' ? 'font-medium text-emerald-400' : 'font-medium text-red-400'}>
              {status === 'won' ? 'Sector Cleared' : 'Mine Detonated'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFlagMode((v) => !v)}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
            flagMode
              ? 'bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
              : 'bg-[var(--void-elevated)] text-[var(--void-muted)] hover:text-[var(--void-text)]'
          }`}
        >
          <Flag className="h-3 w-3" />
          <span>{flagMode ? 'Flagging' : 'Reveal'}</span>
        </button>
      </div>

      <div className="grid grid-cols-9 gap-1.5 rounded-xl bg-[var(--void-bg)] p-2.5">
        {board.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => revealCell(r, c)}
              onContextMenu={(e) => {
                e.preventDefault();
                if (status !== 'playing' || cell.revealed) return;
                setBoard((prev) => {
                  const next = prev.map((rw) => rw.map((cl) => ({...cl})));
                  next[r][c].flagged = !next[r][c].flagged;
                  return next;
                });
              }}
              className={`flex aspect-square items-center justify-center rounded-md font-mono text-xs font-semibold tabular-nums transition-colors ${
                cell.revealed
                  ? cell.mine
                    ? 'bg-red-500/25 text-red-300 border border-red-500/40'
                    : 'bg-[var(--void-surface)] text-[var(--void-text)]'
                  : 'bg-[var(--void-elevated)] text-[var(--void-text)] hover:bg-[var(--void-hover)]'
              }`}
            >
              {cell.revealed
                ? cell.mine
                  ? '*'
                  : cell.adjacent > 0
                    ? cell.adjacent
                    : ''
                : cell.flagged
                  ? 'F'
                  : ''}
            </button>
          )),
        )}
      </div>
    </div>
  );
}
