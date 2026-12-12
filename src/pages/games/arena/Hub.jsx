import { Link } from "react-router-dom";
import clsx from "clsx";
import { intlLocale } from "@/i18n/locale";
import { t } from "./copy";
import {
  attemptsLeft,
  DAILY_LIMITS,
  DIFFICULTIES,
  GAME_IDS,
  QUEST_MISSIONS,
} from "./engine";
import { featuredEvent, useArenaSettings } from "./banner";
import { eventCopy } from "./ArenaBanner";
import { ICONS } from "./icons";

const PLAYABLE = ["sniper", "candle", "trap"];

function fmtPoints(n) {
  return `${n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 1 })}`;
}

/** Today's featured event: the one thing to do next, with its deadline. */
export function TodayPanel({ ranked }) {
  const settings = useArenaSettings();
  const event = featuredEvent(settings);
  const copy = eventCopy(event, ranked ? "client" : "ib");
  return (
    <section className="plane arena-today" aria-labelledby="arena-today-title">
      <div className="arena-today__head">
        <span className="arena-today__icon" aria-hidden="true">
          {copy.icon}
        </span>
        <span className="arena-today__eyebrow">{t("hub.today")}</span>
        {copy.chip ? (
          <span className="arena-today__chip">
            <span aria-hidden="true">{ICONS.clock}</span>
            <bdi>{copy.chip}</bdi>
          </span>
        ) : null}
      </div>
      <h2 id="arena-today-title" className="arena-today__title">
        {copy.title}
      </h2>
      <p className="arena-today__body">{copy.body}</p>
      <Link
        to={copy.to.replace(/^\/games/, "")}
        className="arena-btn arena-btn--primary arena-today__cta"
      >
        {copy.cta}
        <span className="arena-today__chev" aria-hidden="true">
          {ICONS.chevron}
        </span>
      </Link>
    </section>
  );
}

/** This month at a glance: points lead, the rest are supporting numbers. */
export function MonthStats({ ledger, ranked }) {
  const rate = ledger.played
    ? Math.round((ledger.wins / ledger.played) * 100)
    : null;
  const month = new Intl.DateTimeFormat(intlLocale(), {
    month: "long",
    year: "numeric",
  }).format(new Date());
  const left = PLAYABLE.reduce((sum, id) => sum + attemptsLeft(id), 0);
  const cap = PLAYABLE.reduce((sum, id) => sum + DAILY_LIMITS[id], 0);
  const cells = [
    { key: "arena.streak", value: ledger.streak },
    { key: "arena.best", value: ledger.best },
    { key: "arena.winRate", value: rate == null ? "—" : `${rate}%` },
    ranked
      ? { key: "hub.leftToday", value: `${left}/${cap}` }
      : { key: "arena.played", value: ledger.played },
  ];
  return (
    <section className="plane arena-month" aria-labelledby="arena-month-title">
      <div className="arena-month__lead">
        <h2 id="arena-month-title" className="arena-month__label">
          {t("arena.month")}
        </h2>
        <p className="arena-month__value">
          <bdi>{fmtPoints(ledger.balance)}</bdi>
        </p>
        <p className="arena-month__meta">{month}</p>
      </div>
      <dl className="arena-month__grid">
        {cells.map((cell) => (
          <div key={cell.key} className="arena-month__cell">
            <dt>{t(cell.key)}</dt>
            <dd>
              <bdi>{cell.value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ---------- small preview art per game (decorative; colours come from tokens) ----------
const BARS = [
  [8, 20, 12, 24, 1],
  [14, 26, 18, 30, 0],
  [18, 22, 10, 26, 1],
  [12, 18, 8, 22, 1],
  [16, 30, 14, 32, 0],
  [26, 34, 22, 38, 0],
  [30, 24, 18, 34, 1],
  [22, 32, 20, 36, 0],
  [30, 40, 26, 44, 0],
  [38, 34, 28, 42, 1],
];

function Candles({ bars = BARS, x0 = 22, step = 24, base = 58 }) {
  return bars.map(([o, c, l, h, down], i) => {
    const x = x0 + i * step;
    const top = base - Math.max(o, c);
    const bottom = base - Math.min(o, c);
    return (
      <g key={i} className={down ? "arena-art__down" : "arena-art__up"}>
        <line x1={x} x2={x} y1={base - h} y2={base - l} />
        <rect
          x={x - 4}
          y={top}
          width="8"
          height={Math.max(2, bottom - top)}
          rx="1"
        />
      </g>
    );
  });
}

function Art({ id }) {
  return (
    <svg
      className="arena-art"
      viewBox="0 0 300 64"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      {id === "sniper" ? (
        <>
          <Candles />
          <line className="arena-art__tp" x1="0" x2="300" y1="10" y2="10" />
          <line className="arena-art__entry" x1="0" x2="300" y1="24" y2="24" />
          <line className="arena-art__sl" x1="0" x2="300" y1="38" y2="38" />
        </>
      ) : null}
      {id === "candle" ? (
        <>
          <Candles />
          <rect
            className="arena-art__slot"
            x="255"
            y="10"
            width="16"
            height="42"
            rx="3"
          />
          <text className="arena-art__q" x="263" y="36" textAnchor="middle">
            ?
          </text>
        </>
      ) : null}
      {id === "trap" ? (
        <>
          <Candles bars={BARS.slice(0, 8)} />
          <line className="arena-art__key" x1="0" x2="300" y1="20" y2="20" />
          <g className="arena-art__down">
            <line x1="214" x2="214" y1="10" y2="46" />
            <rect x="210" y="14" width="8" height="26" rx="1" />
          </g>
        </>
      ) : null}
      {id === "weekly" ? (
        <>
          <polyline
            className="arena-art__line"
            points="12,52 48,44 82,47 118,36 152,39 186,28 222,31 252,20"
          />
          <line className="arena-art__entry" x1="0" x2="300" y1="16" y2="16" />
          <circle className="arena-art__target" cx="276" cy="16" r="5" />
        </>
      ) : null}
      {id === "quest" ? (
        <>
          <polyline
            className="arena-art__path"
            points="24,46 87,30 150,40 213,22 276,32"
          />
          {[
            [24, 46],
            [87, 30],
            [150, 40],
            [213, 22],
          ].map(([x, y]) => (
            <circle key={x} className="arena-art__node" cx={x} cy={y} r="5" />
          ))}
          <circle className="arena-art__boss" cx="276" cy="32" r="8" />
        </>
      ) : null}
    </svg>
  );
}

/** Game cards: what each game is, how long a call takes, how many rounds are left. */
export function GameCards({ quest, ranked, difficulty, metaFor, ctaFor }) {
  const d = DIFFICULTIES[difficulty] || DIFFICULTIES.easy;
  const chipFor = (id) => {
    if (id === "candle") return t("chip.timer", { s: d.candleSeconds });
    if (id === "trap") return t("chip.timer", { s: d.trapSeconds });
    if (id === "sniper") return t("chip.noTimer");
    if (id === "weekly") return t("chip.weekly");
    if (ranked && quest.done.length === QUEST_MISSIONS.length - 1)
      return t("chip.bossLeft", {
        n: attemptsLeft("boss"),
        total: DAILY_LIMITS.boss,
      });
    return t("chip.boss");
  };
  return (
    <section className="arena-cards" aria-labelledby="arena-games-title">
      <h2
        id="arena-games-title"
        className="arena-section-title arena-cards__title"
      >
        {t("arena.games")}
      </h2>
      <ul className="arena-cards__grid">
        {GAME_IDS.map((id) => {
          const out =
            ranked && DAILY_LIMITS[id] != null && attemptsLeft(id) === 0;
          return (
            <li
              key={id}
              className={clsx(
                "arena-gcard",
                `arena-gcard--${id}`,
                out && "is-out",
              )}
            >
              <Link to={`?game=${id}`} className="arena-gcard__link">
                <span className="arena-gcard__art">
                  <Art id={id} />
                </span>
                <span className="arena-gcard__body">
                  <span className="arena-gcard__top">
                    <span className="arena-gcard__icon" aria-hidden="true">
                      {ICONS[id]}
                    </span>
                    <strong className="arena-gcard__name">
                      {t(`game.${id}`)}
                    </strong>
                  </span>
                  <span className="arena-gcard__dek">
                    {t(`game.${id}.dek`)}
                  </span>
                  <span className="arena-gcard__chips">
                    <span className="arena-gcard__chip">{chipFor(id)}</span>
                    <span
                      className={clsx("arena-gcard__chip", out && "is-muted")}
                    >
                      <bdi>{metaFor(id)}</bdi>
                    </span>
                  </span>
                </span>
                <span className="arena-gcard__cta">
                  {ctaFor(id)}
                  <span className="arena-gcard__chev" aria-hidden="true">
                    {ICONS.chevron}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
