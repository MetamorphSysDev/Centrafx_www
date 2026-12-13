import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import clsx from "clsx";
import { useLocale } from "@/i18n/useLocale";
import { useAuth } from "@/hooks/useAuth";
import { actorFullName } from "@/utils/helpers/actorName";
import { intlLocale } from "@/i18n/locale";
import { t } from "./arena/copy";
import {
  attemptsLeft,
  DAILY_LIMITS,
  DIFFICULTIES,
  DIFFICULTY_IDS,
  GAME_IDS,
  nextFridayCutoff,
  QUEST_MISSIONS,
  readLedger,
  readQuest,
  ROUNDS_PER_SESSION,
} from "./arena/engine";
import { ICONS } from "./arena/icons";
import {
  ArenaContext,
  OutOfAttempts,
  pointsLabel,
  setSoundEnabled,
  soundEnabled,
} from "./arena/shared";
import ArenaAdmin from "./arena/ArenaAdmin";
import { GameCards, MonthStats, TodayPanel } from "./arena/Hub";
import { currentWeeklyEntry } from "./arena/banner";
import ChartSniper from "./arena/ChartSniper";
import CandlePrediction from "./arena/CandlePrediction";
import MarketTrap from "./arena/MarketTrap";
import WeeklyChallenge, { beirutTime } from "./arena/WeeklyChallenge";
import TradingQuest from "./arena/TradingQuest";

const DIFF_KEY = "tikker.arena.difficulty";

function readDifficulty() {
  try {
    const v = localStorage.getItem(DIFF_KEY);
    return DIFFICULTY_IDS.includes(v) ? v : "easy";
  } catch {
    return "easy";
  }
}

function fmtPoints(n) {
  return `${n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 1 })}`;
}

function DifficultyPicker({ value, onChange }) {
  const d = DIFFICULTIES[value];
  return (
    <div className="arena-diff">
      <div
        className="arena-seg"
        role="radiogroup"
        aria-label={t("arena.difficulty")}
      >
        {DIFFICULTY_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value === id}
            className={clsx("arena-seg__btn", value === id && "is-on")}
            onClick={() => onChange(id)}
          >
            {t(`arena.difficulty.${id}`)}
          </button>
        ))}
      </div>
      <span className="arena-diff__hint">
        {t("arena.difficulty.hint", {
          win: `+${d.win}`,
          loss: `−${Math.abs(d.loss)}`,
        })}
      </span>
    </div>
  );
}

function SoundToggle() {
  const [on, setOn] = useState(soundEnabled);
  return (
    <button
      type="button"
      className="arena-icon-btn"
      aria-pressed={on}
      aria-label={t("arena.sound")}
      title={t(on ? "arena.sound.on" : "arena.sound.off")}
      onClick={() => {
        setSoundEnabled(!on);
        setOn(!on);
      }}
    >
      {on ? ICONS.sound : ICONS.mute}
    </button>
  );
}

function gameMeta(quest, ranked) {
  const metaFor = (id) => {
    if (ranked && DAILY_LIMITS[id])
      return t("game.meta.left", {
        n: attemptsLeft(id),
        total: DAILY_LIMITS[id],
      });
    if (id === "weekly")
      return ranked && currentWeeklyEntry()
        ? t("game.meta.weeklyIn")
        : t("game.meta.weekly", { when: beirutTime(nextFridayCutoff()) });
    if (id === "quest")
      return t("game.meta.quest", { done: quest.done.length });
    return t("game.meta.rounds");
  };
  const ctaFor = (id) => {
    if (ranked && DAILY_LIMITS[id] && attemptsLeft(id) === 0)
      return t("hub.outCta");
    if (id === "weekly")
      return ranked && currentWeeklyEntry()
        ? t("banner.weekly.ctaEdit")
        : t("arena.enter");
    if (
      id === "quest" &&
      quest.done.length > 0 &&
      quest.done.length < QUEST_MISSIONS.length
    )
      return t("arena.resume");
    return t("arena.play");
  };
  return { metaFor, ctaFor };
}

function PointsTable() {
  return (
    <details className="plane arena-side-panel arena-points">
      <summary className="arena-points__summary">
        <h2 className="arena-section-title">{t("hub.howPoints")}</h2>
        <span className="arena-points__chev" aria-hidden="true">
          {ICONS.chevron}
        </span>
      </summary>
      <table className="arena-table">
        <thead>
          <tr>
            <th scope="col">{t("arena.difficulty")}</th>
            <th scope="col">{t("arena.rules.win")}</th>
            <th scope="col">{t("arena.rules.loss")}</th>
          </tr>
        </thead>
        <tbody>
          {DIFFICULTY_IDS.map((id) => (
            <tr key={id}>
              <th scope="row">{t(`arena.difficulty.${id}`)}</th>
              <td className="is-up">
                <bdi>+{DIFFICULTIES[id].win}</bdi>
              </td>
              <td className="is-down">
                <bdi>−{Math.abs(DIFFICULTIES[id].loss)}</bdi>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="arena-note">{t("arena.rules.note")}</p>
    </details>
  );
}

function Results({ ledger }) {
  const fmt = new Intl.DateTimeFormat(intlLocale(), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Beirut",
  });
  const rows = ledger.history.slice(0, 6);
  return (
    <section
      className="plane arena-side-panel"
      aria-labelledby="arena-results-title"
    >
      <h2 id="arena-results-title" className="arena-section-title">
        {t("arena.results")}
      </h2>
      {rows.length ? (
        <ol className="arena-results">
          {rows.map((row) => (
            <li key={row.scenarioId} className="arena-results__row">
              <span
                className={clsx(
                  "arena-pip",
                  `arena-pip--${row.outcome === "win" ? "win" : row.outcome === "draw" ? "draw" : "loss"}`,
                )}
                aria-hidden="true"
              />
              <span className="arena-results__copy">
                <strong>{t(`game.${row.game}`)}</strong>
                <span>
                  {t(`arena.difficulty.${row.difficulty}`)} ·{" "}
                  {fmt.format(row.at)}
                </span>
              </span>
              <strong
                className={clsx(
                  "arena-results__pts",
                  row.points > 0
                    ? "is-up"
                    : row.points < 0
                      ? "is-down"
                      : undefined,
                )}
              >
                {pointsLabel(row.points)}
              </strong>
            </li>
          ))}
        </ol>
      ) : (
        <div className="arena-empty">
          <strong>{t("arena.results.empty")}</strong>
          <p>{t("arena.results.emptyBody")}</p>
          <Link className="arena-btn arena-btn--secondary" to="?game=candle">
            {t("game.candle")}
          </Link>
        </div>
      )}
    </section>
  );
}

function Leaderboard({ ledger, username }) {
  return (
    <section
      className="plane arena-side-panel"
      aria-labelledby="arena-lb-title"
    >
      <h2 id="arena-lb-title" className="arena-section-title">
        {t("arena.leaderboard")}
      </h2>
      <div className="arena-empty">
        <strong>{t("arena.leaderboard.empty")}</strong>
        <p>
          {t(
            username
              ? "arena.leaderboard.emptyBody"
              : "arena.leaderboard.emptyBodyIb",
          )}
        </p>
      </div>
      {username ? (
        <div className="arena-lb-you">
          <span className="arena-lb-you__rank" aria-hidden="true">
            —
          </span>
          <strong className="arena-lb-you__name">
            <bdi>{username}</bdi>
            <span className="arena-lb-you__tag">{t("arena.you")}</span>
          </strong>
          <strong className="arena-lb-you__pts">
            <bdi>{fmtPoints(ledger.balance)}</bdi>
          </strong>
        </div>
      ) : null}
    </section>
  );
}

/** Leaderboard name: the username a client set in Settings, else "First L.". */
function usernameOf(actor) {
  const handle = String(
    actor?.display_username || actor?.displayUsername || "",
  ).trim();
  if (handle) return handle;
  const [first, last] = actorFullName(actor).split(/\s+/);
  return first ? `${first}${last ? ` ${last[0]}.` : ""}` : "";
}

/** Trading Games Arena: hub (?game absent) or one game (?game=sniper|candle|trap|weekly|quest). */
function GamesPage() {
  useLocale();
  const { actor, actorType, isAdmin } = useAuth();
  const ranked = actorType === "client";
  const showAdmin = Boolean(
    isAdmin || actorType === "admin" || actorType === "staff",
  );
  const username = usernameOf(actor);
  const [params, setParams] = useSearchParams();
  const game = GAME_IDS.includes(params.get("game"))
    ? params.get("game")
    : null;
  const [difficulty, setDifficulty] = useState(readDifficulty);
  const [ledger, setLedger] = useState(readLedger);
  const [quest, setQuest] = useState(readQuest);

  useEffect(() => {
    try {
      localStorage.setItem(DIFF_KEY, difficulty);
    } catch {
      /* storage unavailable */
    }
  }, [difficulty]);

  useEffect(() => {
    if (!game) {
      setLedger(readLedger());
      setQuest(readQuest());
    }
    window.scrollTo({ top: 0 });
  }, [game]);

  const exit = () => setParams({});
  const arenaValue = useMemo(() => ({ ranked }), [ranked]);
  const usesDifficulty = game && game !== "weekly";

  const screen = useMemo(() => {
    const props = { difficulty, rounds: ROUNDS_PER_SESSION, onExit: exit };
    if (ranked && DAILY_LIMITS[game] != null && attemptsLeft(game) === 0)
      return <OutOfAttempts game={game} onExit={exit} />;
    switch (game) {
      case "sniper":
        return <ChartSniper key={`sniper-${difficulty}`} {...props} />;
      case "candle":
        return <CandlePrediction key={`candle-${difficulty}`} {...props} />;
      case "trap":
        return <MarketTrap key={`trap-${difficulty}`} {...props} />;
      case "weekly":
        return <WeeklyChallenge />;
      case "quest":
        return (
          <TradingQuest key={`quest-${difficulty}`} difficulty={difficulty} />
        );
      default:
        return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, difficulty, ranked]);

  return (
    <ArenaContext.Provider value={arenaValue}>
      <div className={clsx("page page--arena arena", game && `arena--${game}`)}>
        <header className="arena-top">
          {game ? (
            <Link
              to="?"
              className="arena-back"
              onClick={(event) => {
                event.preventDefault();
                exit();
              }}
            >
              <span className="arena-back__icon" aria-hidden="true">
                {ICONS.back}
              </span>
              {t("arena.back")}
            </Link>
          ) : (
            <div className="arena-top__copy">
              <h1 className="arena-title">{t("arena.title")}</h1>
              <p className="arena-dek">{t("arena.dek")}</p>
            </div>
          )}
          <div className="arena-top__actions">
            {!game || usesDifficulty ? (
              <DifficultyPicker value={difficulty} onChange={setDifficulty} />
            ) : null}
            <SoundToggle />
          </div>
        </header>

        {ranked ? null : (
          <p className="arena-preview" role="note">
            {t("arena.preview")}
          </p>
        )}

        {game ? (
          screen
        ) : (
          <>
            <div className="arena-hero">
              <TodayPanel ranked={ranked} />
              {ranked ? <MonthStats ledger={ledger} ranked={ranked} /> : null}
            </div>
            <div className="arena-hub">
              <GameCards
                quest={quest}
                ranked={ranked}
                difficulty={difficulty}
                {...gameMeta(quest, ranked)}
              />
              <div className="arena-hub__side">
                <Leaderboard
                  ledger={ledger}
                  username={ranked ? username : ""}
                />
                {ledger.history.length ? <Results ledger={ledger} /> : null}
                <PointsTable />
              </div>
            </div>
            {showAdmin ? <ArenaAdmin /> : null}
            <p className="arena-practice">{t("arena.practice")}</p>
          </>
        )}
      </div>
    </ArenaContext.Provider>
  );
}

export default GamesPage;
