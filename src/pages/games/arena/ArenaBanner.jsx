import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { useLocale } from "@/i18n/useLocale";
import { intlLocale } from "@/i18n/locale";
import { ROUTES } from "@/app/constants/app-constants";
import { t } from "./copy";
import {
  attemptsLeft,
  DAILY_LIMITS,
  minutesToReset,
  QUEST_MISSIONS,
  readLedger,
  readQuest,
} from "./engine";
import {
  currentWeeklyEntry,
  featuredEvent,
  hideStrip,
  nextMonthStart,
  safeImage,
  stripHidden,
  timeToCutoff,
  useArenaSettings,
} from "./banner";
import { ICONS } from "./icons";

const PLAYABLE = ["sniper", "candle", "trap"];
const gameLink = (id) => `${ROUTES.GAMES}?game=${id}`;

// Prices and points use Western digits with a dot decimal in both languages, like the rest of the desk.
function fmtNum(n, digits = 1) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
  }).format(n);
}

function fmtDay(date) {
  return new Intl.DateTimeFormat(intlLocale(), {
    day: "numeric",
    month: "long",
  }).format(date);
}

export function closesIn() {
  const { d, h, m } = timeToCutoff();
  return d > 0
    ? t("banner.closesIn.days", { d, h })
    : t("banner.closesIn.hours", { h, m });
}

/** Re-render every minute so countdowns stay true. */
function useMinuteTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((v) => v + 1), 60000);
    return () => window.clearInterval(id);
  }, []);
}

/** What the featured event says and where it links, per audience. */
export function eventCopy(event, audience) {
  const ledger = readLedger();
  if (event === "weekly") {
    const entry = audience === "client" ? currentWeeklyEntry() : null;
    return {
      icon: ICONS.weekly,
      chip: closesIn(),
      title: t("banner.weekly.title"),
      body: entry
        ? t("banner.weekly.entered", { price: fmtNum(entry.price, 5) })
        : t("banner.weekly.body", { symbol: "XAUUSD" }),
      cta: entry ? t("banner.weekly.ctaEdit") : t("banner.weekly.cta"),
      to: gameLink("weekly"),
    };
  }
  if (event === "quest") {
    const done = readQuest().done.length;
    return {
      icon: ICONS.quest,
      chip: `${done}/${QUEST_MISSIONS.length}`,
      title: t("banner.quest.title"),
      body: t("banner.quest.body", { done }),
      cta: t("banner.quest.cta"),
      to: gameLink("quest"),
    };
  }
  if (audience === "client" && ledger.played === 0) {
    return {
      icon: ICONS.candle,
      chip: null,
      title: t("banner.new.title"),
      body: t("banner.new.body"),
      cta: t("banner.new.cta"),
      to: gameLink("candle"),
    };
  }
  const next = ["candle", "trap", "sniper"].find((id) => attemptsLeft(id) > 0);
  if (audience === "client" && !next) {
    const mins = minutesToReset();
    return {
      icon: ICONS.trophy,
      chip: null,
      title: t("banner.monthly.title"),
      body: t("banner.monthly.done", {
        reset: t("arena.resetIn", { h: Math.floor(mins / 60), m: mins % 60 }),
      }),
      cta: t("banner.monthly.ctaWeekly"),
      to: gameLink("weekly"),
    };
  }
  return {
    icon: ICONS.trophy,
    chip: null,
    title: t("banner.monthly.title"),
    body: t("banner.monthly.body", { date: fmtDay(nextMonthStart()) }),
    cta: audience === "client" ? t("banner.monthly.cta") : t("hub.previewCta"),
    to: gameLink(audience === "client" ? next : "candle"),
  };
}

/**
 * Home card. audience "client" (Main): own points, streak and rounds left, then the featured event.
 * audience "ib" (My desk): IBs don't play; the card points them at the global ranking.
 */
export function ArenaHomeCard({
  audience = "client",
  settingsOverride = null,
  className,
  panel = true,
}) {
  useLocale();
  useMinuteTick();
  const live = useArenaSettings();
  const settings = settingsOverride || live;
  if (!settings.on) return null;

  const event = featuredEvent(settings);
  const image = safeImage(settings.image);
  const ib = audience !== "client";
  const copy = ib
    ? {
        ...eventCopy(event, "ib"),
        title: t("banner.ib.title"),
        body: t("banner.ib.body", { date: fmtDay(nextMonthStart()) }),
        cta: t("banner.ib.cta"),
        to: ROUTES.GAMES,
      }
    : eventCopy(event, "client");
  const ledger = readLedger();
  const left = PLAYABLE.reduce((sum, id) => sum + attemptsLeft(id), 0);
  const cap = PLAYABLE.reduce((sum, id) => sum + DAILY_LIMITS[id], 0);
  const titleId = `arena-banner-${audience}`;

  return (
    <section
      className={clsx(
        panel && "tk-panel",
        "arena-banner arena-banner--card",
        `arena-banner--${event}`,
        className,
      )}
      aria-labelledby={titleId}
    >
      {image ? (
        <img className="arena-banner__img" src={image} alt="" loading="lazy" />
      ) : null}
      <div className="arena-banner__head">
        <span className="arena-banner__icon" aria-hidden="true">
          {copy.icon}
        </span>
        <span className="arena-banner__eyebrow">{t("banner.eyebrow")}</span>
        {copy.chip ? (
          <span className="arena-banner__chip">
            <span aria-hidden="true">{ICONS.clock}</span>
            <bdi>{copy.chip}</bdi>
          </span>
        ) : null}
      </div>
      <h2 className="arena-banner__title" id={titleId}>
        {copy.title}
      </h2>
      <p className="arena-banner__body">{copy.body}</p>
      {ib ? null : (
        <dl className="arena-banner__stats">
          <div>
            <dt>{t("banner.stat.points")}</dt>
            <dd>
              <bdi>{fmtNum(ledger.balance)}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("banner.stat.streak")}</dt>
            <dd>
              <bdi>{ledger.streak}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("banner.stat.left")}</dt>
            <dd>
              <bdi>
                {left}/{cap}
              </bdi>
            </dd>
          </div>
        </dl>
      )}
      <Link to={copy.to} className="arena-banner__cta">
        {copy.cta}
        <span className="arena-banner__chev" aria-hidden="true">
          {ICONS.chevron}
        </span>
      </Link>
    </section>
  );
}

/** Slim strip under the Arena group's chat header. Closing it hides it until the next Friday cutoff. */
export function ArenaChatStrip({ settingsOverride = null, preview = false }) {
  useLocale();
  useMinuteTick();
  const live = useArenaSettings();
  const settings = settingsOverride || live;
  const [hidden, setHidden] = useState(() => !preview && stripHidden());
  if (!settings.on || hidden) return null;
  const event = featuredEvent(settings);
  const copy = eventCopy(event, "ib");

  return (
    <div className="arena-strip" role="note">
      <span className="arena-strip__icon" aria-hidden="true">
        {copy.icon}
      </span>
      <p className="arena-strip__text">
        <strong>{copy.title}</strong>
        {copy.chip ? (
          <span className="arena-strip__meta">
            <bdi>{copy.chip}</bdi>
          </span>
        ) : null}
      </p>
      <Link to={ROUTES.GAMES} className="arena-strip__link">
        {t("banner.strip.ranking")}
      </Link>
      <button
        type="button"
        className="arena-strip__close"
        aria-label={t("banner.strip.hide")}
        title={t("banner.strip.hide")}
        onClick={() => {
          if (!preview) hideStrip();
          setHidden(true);
        }}
      >
        {ICONS.close}
      </button>
    </div>
  );
}

function monthName(key) {
  const [y, m] = String(key).split("-").map(Number);
  if (!y || !m) return String(key);
  return new Intl.DateTimeFormat(intlLocale(), {
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, 15));
}

/** A result card the system posts into the Arena group (message metadata.arenaCard). */
export function ArenaChatCard({ card }) {
  useLocale();
  if (!card || !["weekly", "monthly", "boss"].includes(card.type)) return null;
  const winners = Array.isArray(card.winners) ? card.winners.slice(0, 3) : [];
  let title;
  let icon;
  if (card.type === "weekly") {
    title = t("card.weekly.title", { symbol: card.symbol || "" });
    icon = ICONS.weekly;
  } else if (card.type === "monthly") {
    title = t("card.monthly.title", { month: monthName(card.month) });
    icon = ICONS.trophy;
  } else {
    title = t("card.boss.title", { name: card.name || "" });
    icon = ICONS.boss;
  }

  return (
    <article className={clsx("arena-card", `arena-card--${card.type}`)}>
      <header className="arena-card__head">
        <span className="arena-card__icon" aria-hidden="true">
          {icon}
        </span>
        <div className="arena-card__titles">
          <span className="arena-card__from">{t("card.from")}</span>
          <strong className="arena-card__title" dir="auto">
            {title}
          </strong>
        </div>
      </header>

      {card.type === "weekly" && card.close ? (
        <p className="arena-card__line">
          <span>{t("card.weekly.close")}</span>
          <bdi className="arena-card__num">{card.close}</bdi>
        </p>
      ) : null}

      {card.type === "boss" ? (
        <dl className="arena-card__facts">
          <div>
            <dt>{t("card.boss.gain")}</dt>
            <dd className="arena-card__gain">
              <bdi>+{fmtNum(Number(card.pct) || 0, 2)}%</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("card.boss.time")}</dt>
            <dd>
              <bdi>{card.time}</bdi>
            </dd>
          </div>
        </dl>
      ) : (
        <ol className="arena-card__podium">
          {winners.map((w, i) => (
            <li
              key={`${w.name}-${i}`}
              className={clsx("arena-card__row", i === 0 && "is-first")}
            >
              <span className="arena-card__rank" aria-hidden="true">
                {i + 1}
              </span>
              <bdi className="arena-card__name">{w.name}</bdi>
              {w.value ? (
                <bdi className="arena-card__num arena-card__value">
                  {w.value}
                </bdi>
              ) : null}
              <span className="arena-card__pts">
                {t("card.pts", { n: fmtNum(Number(w.pts) || 0) })}
              </span>
            </li>
          ))}
        </ol>
      )}

      <Link to={ROUTES.GAMES} className="arena-card__cta">
        {t("card.cta")}
        <span className="arena-banner__chev" aria-hidden="true">
          {ICONS.chevron}
        </span>
      </Link>
    </article>
  );
}
