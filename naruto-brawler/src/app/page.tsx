"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type TechniqueId = "light" | "heavy";

interface FighterTechnique {
  id: TechniqueId;
  name: string;
  description: string;
  damage: number;
  range: number;
  cooldown: number;
  duration: number;
  knockback: number;
  knockup: number;
  color: string;
}

interface Fighter {
  id: string;
  name: string;
  title: string;
  color: string;
  accent: string;
  speed: number;
  jumpForce: number;
  weight: number;
  techniques: Record<TechniqueId, FighterTechnique>;
  flavor: string;
}

type PlayerControls = {
  left: string;
  right: string;
  jump: string;
  light: string;
  heavy: string;
};

type HealthPair = {
  p1: number;
  p2: number;
};

const CANVAS_WIDTH = 1024;
const CANVAS_HEIGHT = 576;
const GROUND_HEIGHT = 96;
const PLAYER_WIDTH = 86;
const PLAYER_HEIGHT = 152;
const GRAVITY = 2100;

const drawRoundedRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - r,
    y + height
  );
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
};

const fighters: Fighter[] = [
  {
    id: "naruto",
    name: "Наруто",
    title: "Клон-ураган",
    color: "#f97316",
    accent: "#fde68a",
    speed: 340,
    jumpForce: 820,
    weight: 0.95,
    flavor:
      "Неудержимый ниндзя Конохи, использующий клоны и энтропию чакры, чтобы захлестнуть соперника волной тайдзюцу.",
    techniques: {
      light: {
        id: "light",
        name: "Комбо Теневых Клонов",
        description:
          "Быстрый шквал ударов клонов. Отличная опция для давления и сбивания блока.",
        damage: 12,
        range: 120,
        cooldown: 360,
        duration: 340,
        knockback: 260,
        knockup: 190,
        color: "#fb923c",
      },
      heavy: {
        id: "heavy",
        name: "Расенган",
        description:
          "Концентрированный шар чакры. Медленный старт, но огромный урон и сильный отскок.",
        damage: 26,
        range: 170,
        cooldown: 1500,
        duration: 720,
        knockback: 420,
        knockup: 260,
        color: "#38bdf8",
      },
    },
  },
  {
    id: "sasuke",
    name: "Саске",
    title: "Громовой клинок",
    color: "#6366f1",
    accent: "#c4b5fd",
    speed: 360,
    jumpForce: 780,
    weight: 1.05,
    flavor:
      "Прачечная молний Учиха. Управляет дистанцией стремительными рывками и разящими разрядами чакры.",
    techniques: {
      light: {
        id: "light",
        name: "Чидори Нагаси",
        description:
          "Электрический выброс вокруг тела, наказывает агрессию и оставляет врага в ступоре.",
        damage: 13,
        range: 130,
        cooldown: 420,
        duration: 360,
        knockback: 280,
        knockup: 180,
        color: "#818cf8",
      },
      heavy: {
        id: "heavy",
        name: "Кирин",
        description:
          "Призыв молнии с небес. Требует подготовки, но почти гарантированно переворачивает ход боя.",
        damage: 30,
        range: 220,
        cooldown: 1800,
        duration: 820,
        knockback: 520,
        knockup: 300,
        color: "#a855f7",
      },
    },
  },
  {
    id: "sakura",
    name: "Сакура",
    title: "Бесконечная мощь",
    color: "#ec4899",
    accent: "#f9a8d4",
    speed: 320,
    jumpForce: 760,
    weight: 1.1,
    flavor:
      "Медик-ниндзя с сокрушительными тайдзюцу. Терпеливо ждет момент, чтобы обрушить суперудар и восстановить силы.",
    techniques: {
      light: {
        id: "light",
        name: "Шквал Цунадэ",
        description:
          "Серия точных ладонных ударов. Быстрая и надежная опция для прорыва защиты.",
        damage: 11,
        range: 110,
        cooldown: 320,
        duration: 320,
        knockback: 230,
        knockup: 200,
        color: "#f472b6",
      },
      heavy: {
        id: "heavy",
        name: "Божественный Кулак",
        description:
          "Сфокусированная чакра в ударе. Взрывает землю, наносит колоссальный урон и частично лечит Сакуру.",
        damage: 28,
        range: 160,
        cooldown: 1600,
        duration: 760,
        knockback: 460,
        knockup: 340,
        color: "#be123c",
      },
    },
  },
];

const fighterById = fighters.reduce<Record<string, Fighter>>((acc, fighter) => {
  acc[fighter.id] = fighter;
  return acc;
}, {});

const PLAYER_CONTROLS: [PlayerControls, PlayerControls] = [
  {
    left: "a",
    right: "d",
    jump: "w",
    light: "f",
    heavy: "g",
  },
  {
    left: "ArrowLeft",
    right: "ArrowRight",
    jump: "ArrowUp",
    light: "k",
    heavy: "l",
  },
];

interface GameEngine {
  destroy: () => void;
  reset: () => void;
}

interface CreateEngineOptions {
  canvas: HTMLCanvasElement;
  fighters: [Fighter, Fighter];
  onHealth: (health: HealthPair) => void;
  onMatchEnd: (winnerIndex: 0 | 1) => void;
}

interface ActiveAttack {
  technique: FighterTechnique;
  elapsed: number;
  hasHit: boolean;
}

interface PlayerState {
  fighter: Fighter;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  health: number;
  maxHealth: number;
  cooldowns: Record<TechniqueId, number>;
  activeAttack: ActiveAttack | null;
  stunTimer: number;
  auraPulse: number;
}

type Inputs = {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpBuffered: boolean;
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const createGameEngine = ({
  canvas,
  fighters: selectedFighters,
  onHealth,
  onMatchEnd,
}: CreateEngineOptions): GameEngine => {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context is not available");
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const inputs: [Inputs, Inputs] = [
    { left: false, right: false, jump: false, jumpBuffered: false },
    { left: false, right: false, jump: false, jumpBuffered: false },
  ];

  const players: [PlayerState, PlayerState] = selectedFighters.map(
    (fighter, index) => ({
      fighter,
      x:
        index === 0
          ? CANVAS_WIDTH * 0.22
          : CANVAS_WIDTH * 0.78 - PLAYER_WIDTH,
      y: CANVAS_HEIGHT - GROUND_HEIGHT - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      facing: index === 0 ? 1 : -1,
      health: 100,
      maxHealth: 100,
      cooldowns: { light: 0, heavy: 0 },
      activeAttack: null,
      stunTimer: 0,
      auraPulse: Math.random() * 1000,
    })
  ) as [PlayerState, PlayerState];

  let isRunning = true;
  let lastTimestamp = performance.now();
  let animationFrame = 0;
  let roundOver = false;

  const normalizeKey = (key: string) =>
    key.length === 1 ? key.toLowerCase() : key;

  const handleKeyDown = (event: KeyboardEvent) => {
    const key = normalizeKey(event.key);

    PLAYER_CONTROLS.forEach((controls, index) => {
      const playerInputs = inputs[index];
      if (key === normalizeKey(controls.left)) {
        playerInputs.left = true;
      } else if (key === normalizeKey(controls.right)) {
        playerInputs.right = true;
      } else if (key === controls.jump) {
        playerInputs.jump = true;
        playerInputs.jumpBuffered = true;
      } else if (key === normalizeKey(controls.light)) {
        attemptAttack(index as 0 | 1, "light");
      } else if (key === normalizeKey(controls.heavy)) {
        attemptAttack(index as 0 | 1, "heavy");
      }
    });
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    const key = normalizeKey(event.key);

    PLAYER_CONTROLS.forEach((controls, index) => {
      const playerInputs = inputs[index];
      if (key === normalizeKey(controls.left)) {
        playerInputs.left = false;
      } else if (key === normalizeKey(controls.right)) {
        playerInputs.right = false;
      } else if (key === controls.jump) {
        playerInputs.jump = false;
      }
    });
  };

  const attemptAttack = (playerIndex: 0 | 1, attackId: TechniqueId) => {
    const player = players[playerIndex];
    if (roundOver) return;
    if (player.cooldowns[attackId] > 0) return;
    if (player.activeAttack) return;

    const technique = player.fighter.techniques[attackId];
    player.cooldowns[attackId] = technique.cooldown;
    player.activeAttack = {
      technique,
      elapsed: 0,
      hasHit: false,
    };

    if (attackId === "heavy" && player.fighter.id === "sakura") {
      player.health = clamp(player.health + 6, 0, player.maxHealth);
    }

    if (player.stunTimer > 0) {
      player.stunTimer = 0;
    }
  };

  const update = (timestamp: number) => {
    if (!isRunning) {
      return;
    }
    const deltaMs = timestamp - lastTimestamp;
    const deltaSeconds = Math.min(deltaMs / 1000, 0.04);
    lastTimestamp = timestamp;

    for (let i = 0; i < players.length; i += 1) {
      const player = players[i];
      const opponent = players[i === 0 ? 1 : 0];
      const input = inputs[i];

      player.auraPulse += deltaMs * 0.002;

      player.cooldowns.light = Math.max(0, player.cooldowns.light - deltaMs);
      player.cooldowns.heavy = Math.max(0, player.cooldowns.heavy - deltaMs);

      if (player.activeAttack) {
        player.activeAttack.elapsed += deltaMs;
        if (player.activeAttack.elapsed >= player.activeAttack.technique.duration) {
          player.activeAttack = null;
        }
      }

      player.stunTimer = Math.max(0, player.stunTimer - deltaMs);

      if (player.stunTimer <= 0) {
        const horizontal =
          (input.left ? -1 : 0) + (input.right ? 1 : 0);
        player.vx = horizontal * player.fighter.speed;
      } else {
        player.vx *= 0.85;
      }

      const onGround =
        player.y >= CANVAS_HEIGHT - GROUND_HEIGHT - PLAYER_HEIGHT - 1;
      if (input.jumpBuffered && onGround && player.stunTimer <= 0) {
        player.vy = -player.fighter.jumpForce;
        input.jumpBuffered = false;
      }

      player.vy += GRAVITY * deltaSeconds * player.fighter.weight;
      player.x += player.vx * deltaSeconds;
      player.y += player.vy * deltaSeconds;

      if (player.y >= CANVAS_HEIGHT - GROUND_HEIGHT - PLAYER_HEIGHT) {
        player.y = CANVAS_HEIGHT - GROUND_HEIGHT - PLAYER_HEIGHT;
        player.vy = 0;
      }

      const minX = 40;
      const maxX = CANVAS_WIDTH - 40 - PLAYER_WIDTH;
      player.x = clamp(player.x, minX, maxX);

      player.facing = player.x + PLAYER_WIDTH / 2 < opponent.x + PLAYER_WIDTH / 2 ? 1 : -1;
    }

    resolveAttacks();
    draw();

    animationFrame = requestAnimationFrame(update);
  };

  const resolveAttacks = () => {
    handleAttack(0, 1);
    handleAttack(1, 0);

    function handleAttack(attackingIndex: number, defendingIndex: number) {
      const attackerState = players[attackingIndex as 0 | 1];
      const defenderState = players[defendingIndex as 0 | 1];
      const attack = attackerState.activeAttack;
      if (!attack || attack.hasHit || roundOver) return;

      const technique = attack.technique;
      const attackWindow = technique.duration * 0.3;
      if (attack.elapsed < attackWindow * 0.5) {
        return;
      }

      const facing = attackerState.facing;
      const range = technique.range;
      const attackBox = {
        x:
          facing === 1
            ? attackerState.x + PLAYER_WIDTH
            : attackerState.x - range,
        y: attackerState.y + 20,
        width: range,
        height: PLAYER_HEIGHT - 40,
      };

      const defenderBox = {
        x: defenderState.x,
        y: defenderState.y,
        width: PLAYER_WIDTH,
        height: PLAYER_HEIGHT,
      };

      if (rectsOverlap(attackBox, defenderBox)) {
        defenderState.health = clamp(
          defenderState.health - technique.damage,
          0,
          defenderState.maxHealth
        );
        defenderState.vx =
          technique.knockback * (attackerState.facing === 1 ? 1 : -1);
        defenderState.vy = Math.min(
          defenderState.vy,
          -technique.knockup
        );
        defenderState.stunTimer = Math.max(
          defenderState.stunTimer,
          technique.duration * 0.8
        );

        attack.hasHit = true;

        onHealth({
          p1: players[0].health,
          p2: players[1].health,
        });

        if (defenderState.health <= 0) {
          roundOver = true;
          isRunning = false;
          setTimeout(() => onMatchEnd(attackingIndex as 0 | 1), 60);
        }
      }
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0, "#0f172a");
    sky.addColorStop(1, "#1e293b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = "#020617";
    ctx.fillRect(
      0,
      CANVAS_HEIGHT - GROUND_HEIGHT,
      CANVAS_WIDTH,
      GROUND_HEIGHT
    );

    ctx.strokeStyle = "#38bdf8";
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 14; i += 1) {
      ctx.beginPath();
      ctx.arc(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT - 40,
        180 + i * 30,
        0,
        Math.PI
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    players.forEach((player, index) => {
      const pulse =
        Math.sin((player.auraPulse + index * 80) * 0.03) * 0.3 + 0.5;

      const centerX = player.x + PLAYER_WIDTH / 2;
      const centerY = player.y + PLAYER_HEIGHT / 2;
      const auraRadius = PLAYER_WIDTH * 0.9;
      const auraGradient = ctx.createRadialGradient(
        centerX,
        centerY,
        auraRadius * 0.1,
        centerX,
        centerY,
        auraRadius
      );
      auraGradient.addColorStop(0, `${player.fighter.accent}AA`);
      auraGradient.addColorStop(1, `${player.fighter.accent}00`);
      ctx.globalAlpha = 0.45 + pulse * 0.2;
      ctx.fillStyle = auraGradient;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, auraRadius, auraRadius * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(
        player.x - 8,
        player.y - 16,
        PLAYER_WIDTH + 16,
        PLAYER_HEIGHT + 24
      );

      ctx.fillStyle = player.fighter.color;
      ctx.fillRect(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT);

      ctx.fillStyle = "#fff1f2";
      ctx.fillRect(
        player.x + PLAYER_WIDTH * 0.2,
        player.y + PLAYER_HEIGHT * 0.12,
        PLAYER_WIDTH * 0.2,
        PLAYER_HEIGHT * 0.18
      );

      ctx.fillStyle = "#1f2937";
      ctx.fillRect(
        player.x + PLAYER_WIDTH * 0.2 - 6,
        player.y + PLAYER_HEIGHT * 0.3,
        PLAYER_WIDTH * 0.6,
        PLAYER_HEIGHT * 0.45
      );

      ctx.fillStyle = player.fighter.accent;
      ctx.fillRect(
        player.x + PLAYER_WIDTH * 0.05,
        player.y + PLAYER_HEIGHT * 0.45,
        PLAYER_WIDTH * 0.9,
        PLAYER_HEIGHT * 0.55
      );

      ctx.fillStyle = "#0b1120";
      ctx.fillRect(
        player.x + PLAYER_WIDTH * 0.25,
        player.y + PLAYER_HEIGHT * 0.85,
        PLAYER_WIDTH * 0.2,
        PLAYER_HEIGHT * 0.15
      );
      ctx.fillRect(
        player.x + PLAYER_WIDTH * 0.55,
        player.y + PLAYER_HEIGHT * 0.85,
        PLAYER_WIDTH * 0.2,
        PLAYER_HEIGHT * 0.15
      );

      if (player.activeAttack) {
        const attack = player.activeAttack;
        const progress =
          (attack.elapsed / attack.technique.duration) * 1.2;
        const reach = attack.technique.range;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = attack.technique.color;
        drawRoundedRect(
          ctx,
          player.facing === 1
            ? player.x + PLAYER_WIDTH - 10
            : player.x - reach + 10,
          player.y + PLAYER_HEIGHT * 0.25,
          reach,
          PLAYER_HEIGHT * 0.4,
          16
        );
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = attack.technique.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        const startX =
          player.facing === 1
            ? player.x + PLAYER_WIDTH / 2
            : player.x + PLAYER_WIDTH / 2 - reach;
        ctx.moveTo(startX, player.y + PLAYER_HEIGHT * 0.25);
        ctx.lineTo(
          startX + reach * (player.facing === 1 ? progress : -progress),
          player.y + PLAYER_HEIGHT * 0.1
        );
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    });
  };

  const rectsOverlap = (
    a: { x: number; y: number; width: number; height: number },
    b: { x: number; y: number; width: number; height: number }
  ) =>
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;

  const start = () => {
    lastTimestamp = performance.now();
    animationFrame = requestAnimationFrame(update);
  };

  const stop = () => {
    cancelAnimationFrame(animationFrame);
    isRunning = false;
  };

  const reset = () => {
    stop();
    onHealth({
      p1: players[0].health,
      p2: players[1].health,
    });
  };

  const destroy = () => {
    stop();
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
  };

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  start();

  return { destroy, reset };
};

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [selectedP1, setSelectedP1] = useState<string>("naruto");
  const [selectedP2, setSelectedP2] = useState<string>("sasuke");
  const [health, setHealth] = useState<HealthPair>({ p1: 100, p2: 100 });
  const [winner, setWinner] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const playersMeta = useMemo<[Fighter, Fighter]>(() => {
    const fallback = fighters[0];
    const primary = fighters[1] ?? fallback;
    const p1 = fighterById[selectedP1] ?? fallback;
    const p2 = fighterById[selectedP2] ?? (selectedP1 === fallback.id ? primary : fallback);
    return [p1, p2];
  }, [selectedP1, selectedP2]);

  useEffect(() => {
    return () => {
      engineRef.current?.destroy();
    };
  }, []);

  const startMatch = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    engineRef.current?.destroy();
     engineRef.current = null;
    setWinner(null);
    setHealth({ p1: 100, p2: 100 });

    const engine = createGameEngine({
      canvas,
      fighters: playersMeta,
      onHealth: (h) => {
        setHealth({
          p1: Math.round(h.p1),
          p2: Math.round(h.p2),
        });
      },
      onMatchEnd: (winnerIndex) => {
        const fighter = playersMeta[winnerIndex];
        setWinner(`${fighter.name} побеждает!`);
        engineRef.current?.destroy();
        engineRef.current = null;
        setRunning(false);
      },
    });

    engineRef.current = engine;
    setRunning(true);
  };

  const stopMatch = () => {
    engineRef.current?.destroy();
    engineRef.current = null;
    setRunning(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 md:py-16">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-400">
              2D спрайтовый файтинг
            </p>
            <h1 className="text-3xl font-semibold md:text-4xl">
              Чакра Арена: Наруто vs Саске vs Сакура
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 md:text-base">
              Управляй любимыми героями из вселенной Наруто, комбинируй техники и набирай чакру, чтобы одержать верх.
            </p>
          </div>
          <button
            type="button"
            onClick={running ? stopMatch : startMatch}
            className="rounded-full bg-emerald-500 px-6 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 md:text-base"
          >
            {running ? "Остановить бой" : "Начать бой"}
          </button>
        </header>

        <section className="grid gap-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl shadow-emerald-500/10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col gap-4">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="w-full rounded-2xl border border-slate-800 bg-slate-950 shadow-inner shadow-slate-900"
            />

            <div className="grid gap-4 text-xs md:grid-cols-2 md:text-sm">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <h2 className="text-sm font-semibold text-slate-100 md:text-base">
                  Игрок 1 — {playersMeta[0]?.name}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {playersMeta[0]?.flavor}
                </p>
                <dl className="mt-3 space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <dt>Движение</dt>
                    <dd>
                      <span className="font-semibold text-emerald-400">A / D</span>
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Прыжок</dt>
                    <dd>
                      <span className="font-semibold text-emerald-400">W</span>
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Легкая техника</dt>
                    <dd>
                      <span className="font-semibold text-emerald-400">F</span> —{" "}
                      {playersMeta[0]?.techniques.light.name}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Тяжелая техника</dt>
                    <dd>
                      <span className="font-semibold text-emerald-400">G</span> —{" "}
                      {playersMeta[0]?.techniques.heavy.name}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <h2 className="text-sm font-semibold text-slate-100 md:text-base">
                  Игрок 2 — {playersMeta[1]?.name}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {playersMeta[1]?.flavor}
                </p>
                <dl className="mt-3 space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <dt>Движение</dt>
                    <dd>
                      <span className="font-semibold text-indigo-400">
                        ← / →
                      </span>
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Прыжок</dt>
                    <dd>
                      <span className="font-semibold text-indigo-400">↑</span>
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Легкая техника</dt>
                    <dd>
                      <span className="font-semibold text-indigo-400">K</span> —{" "}
                      {playersMeta[1]?.techniques.light.name}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Тяжелая техника</dt>
                    <dd>
                      <span className="font-semibold text-indigo-400">L</span> —{" "}
                      {playersMeta[1]?.techniques.heavy.name}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                Панель здоровья
              </h2>
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex justify-between text-xs uppercase tracking-wide text-slate-400">
                    <span>{playersMeta[0]?.name}</span>
                    <span>{health.p1} HP</span>
                  </div>
                  <div className="mt-1 h-3 rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-200"
                      style={{ width: `${clamp(health.p1, 0, 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs uppercase tracking-wide text-slate-400">
                    <span className="text-right">{playersMeta[1]?.name}</span>
                    <span>{health.p2} HP</span>
                  </div>
                  <div className="mt-1 h-3 rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-200"
                      style={{ width: `${clamp(health.p2, 0, 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {winner && (
                <div className="mt-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center text-sm font-semibold text-emerald-200 shadow-lg shadow-emerald-500/10">
                  {winner}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                Выбор бойцов
              </h2>
              <div className="mt-4 space-y-3 text-sm">
                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-400">
                  Игрок 1
                  <select
                    value={selectedP1}
                    onChange={(event) => setSelectedP1(event.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-0"
                  >
                    {fighters.map((fighter) => (
                      <option
                        key={fighter.id}
                        value={fighter.id}
                      >
                        {fighter.name} — {fighter.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-400">
                  Игрок 2
                  <select
                    value={selectedP2}
                    onChange={(event) => setSelectedP2(event.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-0"
                  >
                    {fighters.map((fighter) => (
                      <option
                        key={fighter.id}
                        value={fighter.id}
                      >
                        {fighter.name} — {fighter.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                Техники и советы
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-300">
                {playersMeta.map((fighter, index) => (
                  <li
                    key={fighter?.id ?? index}
                    className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {index === 0 ? "Игрок 1" : "Игрок 2"}
                    </p>
                    <p className="text-base font-semibold text-slate-100">
                      {fighter?.name} · {fighter?.title}
                    </p>
                    <div className="mt-3 space-y-2 text-sm">
                      <p className="font-semibold text-slate-200">
                        {fighter?.techniques.light.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {fighter?.techniques.light.description}
                      </p>
                      <p className="font-semibold text-slate-200">
                        {fighter?.techniques.heavy.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {fighter?.techniques.heavy.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
