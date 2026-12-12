import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { t } from "./copy";
import {
  attemptsLeft,
  BOSS,
  bossScenario,
  completeMission,
  DAILY_LIMITS,
  QUEST_MISSIONS,
  readQuest,
  spendAttempt,
} from "./engine";
import CandleChart, { formatPrice } from "./CandleChart";
import { GameHeader, MetaStat, resetLabel, sfx, useArena } from "./shared";
import { ICONS } from "./icons";
import CandlePrediction from "./CandlePrediction";
import MarketTrap from "./MarketTrap";
import ChartSniper from "./ChartSniper";

const usd = (n, sign = false) => {
  const abs = Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (!sign) return `$${abs}`;
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}$${abs}`;
};

function missionState(quest, index) {
  const mission = QUEST_MISSIONS[index];
  if (quest.done.includes(mission.id)) return "done";
  const firstOpen = QUEST_MISSIONS.findIndex((m) => !quest.done.includes(m.id));
  return index === firstOpen ? "open" : "locked";
}

/** Final Boss: a virtual USD 10,000 account on a moving gold chart. +3% wins, −2% drawdown or the clock ends it. */
function BossBattle({ onEnd }) {
  const { ranked } = useArena();
  const [left, setLeft] = useState(() => attemptsLeft("boss"));
  const [scenario] = useState(() => bossScenario());
  const [tick, setTick] = useState(40);
  const [running, setRunning] = useState(false);
  const [position, setPosition] = useState(null); // { dir: 1|-1, entry }
  const [realized, setRealized] = useState(0);
  const [ended, setEnded] = useState(null);
  const startTick = 40;
  const elapsed = tick - startTick;
  const price = scenario.candles[tick].c;
  const open = position
    ? (price - position.entry) * position.dir * scenario.lot
    : 0;
  const pnl = realized + open;
  const equity = BOSS.capital + pnl;
  const target = BOSS.capital * BOSS.target;
  const floor = -BOSS.capital * BOSS.maxDrawdown;
  const endRef = useRef(false);

  const finish = useCallback(
    (reason) => {
      if (endRef.current) return;
      endRef.current = true;
      setRunning(false);
      setEnded(reason);
      sfx(reason === "win" ? "win" : "loss");
      onEnd?.(reason === "win");
    },
    [onEnd],
  );

  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(
      () => setTick((v) => Math.min(v + 1, startTick + BOSS.seconds)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    if (pnl >= target) finish("win");
    else if (pnl <= floor) finish("dd");
    else if (elapsed >= BOSS.seconds) {
      setRealized(pnl);
      setPosition(null);
      finish(pnl >= target ? "win" : "time");
    }
  }, [running, pnl, target, floor, elapsed, finish]);

  const trade = (dir) => {
    if (!running) return;
    sfx("lock");
    if (position)
      setRealized(
        (r) => r + (price - position.entry) * position.dir * scenario.lot,
      );
    setPosition(dir ? { dir, entry: price } : null);
  };

  const shown = scenario.candles.slice(Math.max(0, tick - 60), tick + 1);
  const progress = (pnl - floor) / (target - floor);
  const zero = -floor / (target - floor);
  const secondsLeft = BOSS.seconds - elapsed;

  return (
    <div className="arena-stage arena-stage--boss">
      <section className="plane arena-board">
        <div className="arena-board__top">
          <strong className="arena-board__sym">
            {scenario.instrument.symbol}
          </strong>
          <span className="arena-board__px">{formatPrice(price, 2)}</span>
          <span className="arena-board__tf">1m</span>
          <span
            className={clsx(
              "arena-tag",
              running ? "arena-tag--live" : "arena-tag--muted",
            )}
            dir="ltr"
          >
            {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
            {String(secondsLeft % 60).padStart(2, "0")}
          </span>
        </div>
        <CandleChart
          candles={shown}
          digits={2}
          symbol={scenario.instrument.symbol}
          height={300}
          slots={64}
          levels={
            position
              ? [
                  {
                    id: "pos",
                    price: position.entry,
                    tone: position.dir > 0 ? "tp" : "sl",
                    label: t(position.dir > 0 ? "quest.long" : "quest.short"),
                  },
                ]
              : []
          }
        />
        <div className="arena-progress">
          <div className="arena-progress__head">
            <span>{t("quest.progress")}</span>
            <strong
              className={pnl > 0 ? "is-up" : pnl < 0 ? "is-down" : undefined}
            >
              {t("quest.pnl")}:{" "}
              <bdi>{`${usd(pnl, true)} (${pnl >= 0 ? "+" : "−"}${Math.abs((pnl / BOSS.capital) * 100).toFixed(2)}%)`}</bdi>
            </strong>
          </div>
          <div
            className="arena-progress__track"
            dir="ltr"
            role="meter"
            aria-valuemin={floor}
            aria-valuemax={target}
            aria-valuenow={Math.round(pnl)}
            aria-label={t("quest.progress")}
          >
            <span
              className="arena-progress__zero"
              style={{ insetInlineStart: `${zero * 100}%` }}
            />
            <span
              className="arena-progress__mark"
              style={{
                insetInlineStart: `${Math.max(0, Math.min(1, progress)) * 100}%`,
              }}
            />
          </div>
          <div className="arena-progress__scale" dir="ltr">
            <span>
              −2% <small>({usd(floor, true)})</small>
            </span>
            <span style={{ insetInlineStart: `${zero * 100}%` }}>
              0% <small>({usd(BOSS.capital)})</small>
            </span>
            <span>
              +3% <small>({usd(target, true)})</small>
            </span>
          </div>
        </div>
      </section>

      <aside className="plane arena-controls">
        <dl className="arena-battle">
          <div>
            <dt>{t("quest.equity")}</dt>
            <dd>{usd(equity)}</dd>
          </div>
          <div>
            <dt>{t("quest.position")}</dt>
            <dd>
              {position
                ? `${t(position.dir > 0 ? "quest.long" : "quest.short")} @ ${formatPrice(position.entry, 2)}`
                : t("quest.flat")}
            </dd>
          </div>
        </dl>
        {ended ? (
          <div
            className={clsx(
              "arena-result",
              ended === "win" ? "arena-result--win" : "arena-result--loss",
            )}
            aria-live="polite"
          >
            <h2 className="arena-result__title">
              {t(
                ended === "win"
                  ? "quest.bossWin"
                  : ended === "dd"
                    ? "quest.bossDd"
                    : "quest.bossTime",
              )}
            </h2>
          </div>
        ) : running ? (
          <>
            <div className="arena-side">
              <button
                type="button"
                className={clsx(
                  "arena-side__btn arena-side__btn--buy",
                  position?.dir > 0 && "is-on",
                )}
                onClick={() => trade(1)}
              >
                <span className="arena-side__icon">{ICONS.up}</span>
                {t("sniper.buy")}
              </button>
              <button
                type="button"
                className={clsx(
                  "arena-side__btn arena-side__btn--sell",
                  position?.dir < 0 && "is-on",
                )}
                onClick={() => trade(-1)}
              >
                <span className="arena-side__icon">{ICONS.down}</span>
                {t("sniper.sell")}
              </button>
            </div>
            <button
              type="button"
              className="arena-btn arena-btn--secondary arena-btn--block"
              onClick={() => trade(0)}
              disabled={!position}
            >
              {t("quest.close")}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="arena-btn arena-btn--primary arena-btn--block"
              disabled={ranked && left === 0}
              onClick={() => {
                if (ranked) {
                  spendAttempt("boss");
                  setLeft(attemptsLeft("boss"));
                }
                setRunning(true);
              }}
            >
              <span className="arena-btn__icon">{ICONS.play}</span>
              {t("quest.startBoss")}
            </button>
            {ranked ? (
              <p className="arena-note arena-note--limit">
                {left === 0
                  ? `${t("arena.limit.used", { total: DAILY_LIMITS.boss })} ${resetLabel()}`
                  : t("arena.limit.left", {
                      n: left,
                      total: DAILY_LIMITS.boss,
                    })}
              </p>
            ) : null}
          </>
        )}
        <p className="arena-note">{t("quest.rulesNote")}</p>
      </aside>
    </div>
  );
}

function TradingQuest({ difficulty }) {
  const [quest, setQuest] = useState(() => readQuest());
  const firstOpen = QUEST_MISSIONS.findIndex((m) => !quest.done.includes(m.id));
  const [selected, setSelected] = useState(
    firstOpen < 0 ? QUEST_MISSIONS.length - 1 : firstOpen,
  );
  const [playing, setPlaying] = useState(false);
  const [verdict, setVerdict] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const mission = QUEST_MISSIONS[selected];
  const state = missionState(quest, selected);

  const endMission = useCallback(
    (passed) => {
      if (passed) setQuest(completeMission(mission.id));
      setVerdict(passed ? "passed" : "failed");
      setPlaying(false);
    },
    [mission.id],
  );

  const onSessionEnd = (session) =>
    endMission(
      session.results.filter((r) => r.outcome === "win").length >= mission.pass,
    );

  const startMission = () => {
    setVerdict(null);
    setRunKey((k) => k + 1);
    setPlaying(true);
  };

  const embedded = useMemo(() => {
    const props = {
      difficulty: mission.difficulty || difficulty,
      rounds: mission.rounds,
      onExit: () => setPlaying(false),
      onSessionEnd,
      embedded: true,
      title: t(`quest.m.${mission.id}`),
      dek: t(`quest.m.${mission.id}.dek`),
    };
    if (mission.game === "candle")
      return <CandlePrediction key={runKey} {...props} />;
    if (mission.game === "trap") return <MarketTrap key={runKey} {...props} />;
    if (mission.game === "sniper")
      return <ChartSniper key={runKey} {...props} />;
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey, mission, difficulty]);

  const doneCount = quest.done.length;

  return (
    <div className="arena-game arena-game--quest">
      <GameHeader
        title={t("game.quest")}
        dek={t("game.quest.dek")}
        icon={ICONS.quest}
      >
        <MetaStat label={t("quest.capital")} value={usd(BOSS.capital)} />
        <MetaStat label={t("quest.target")} value="+3%" tone="up" />
        <MetaStat label={t("quest.drawdown")} value="−2%" tone="down" />
        <MetaStat
          label={t("quest.time")}
          value={t("quest.minutes", { n: 5 })}
        />
      </GameHeader>

      <section
        className="plane arena-mapwrap"
        aria-label={t("game.meta.quest", { done: doneCount })}
      >
        <ol className="arena-map">
          {QUEST_MISSIONS.map((m, i) => {
            const s = missionState(quest, i);
            return (
              <li
                key={m.id}
                className={clsx(
                  "arena-map__stop",
                  `is-${s}`,
                  selected === i && "is-selected",
                )}
              >
                <button
                  type="button"
                  className="arena-map__btn"
                  onClick={() => {
                    setSelected(i);
                    setPlaying(false);
                    setVerdict(null);
                  }}
                  aria-current={selected === i ? "step" : undefined}
                  disabled={playing}
                >
                  <span className="arena-map__node" aria-hidden="true">
                    {s === "done"
                      ? ICONS.check
                      : s === "locked"
                        ? ICONS.lock
                        : m.id === "boss"
                          ? ICONS.boss
                          : ICONS.play}
                  </span>
                  <span className="arena-map__copy">
                    <strong>
                      {i + 1}. {t(`quest.m.${m.id}`)}
                    </strong>
                    <span>{t(`quest.m.${m.id}.dek`)}</span>
                    <em
                      className={clsx(
                        "arena-tag",
                        s === "done"
                          ? "arena-tag--done"
                          : s === "open"
                            ? "arena-tag--live"
                            : "arena-tag--muted",
                      )}
                    >
                      {s === "done"
                        ? t("quest.complete")
                        : s === "open"
                          ? t("quest.play")
                          : t("quest.locked")}
                    </em>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {playing && mission.game !== "boss" ? (
        embedded
      ) : (
        <section className="plane arena-mission">
          <header className="arena-mission__head">
            <span className="arena-mission__icon" aria-hidden="true">
              {mission.id === "boss" ? ICONS.boss : ICONS.quest}
            </span>
            <div>
              <h2 className="arena-mission__title">
                {t(`quest.m.${mission.id}`)}
              </h2>
              <p className="arena-mission__dek">
                {t(`quest.m.${mission.id}.dek`)}
              </p>
            </div>
            <span className="arena-tag">
              {t("quest.mission", {
                n: selected + 1,
                total: QUEST_MISSIONS.length,
              })}
            </span>
          </header>

          {verdict ? (
            <p
              className={clsx(
                "arena-verdict",
                verdict === "passed" ? "is-up" : "is-down",
              )}
              role="status"
            >
              {t(verdict === "passed" ? "quest.passed" : "quest.failed")}
            </p>
          ) : null}

          {mission.id === "boss" && state !== "locked" ? (
            <p className="arena-mission__goal">{t("quest.bossGoal")}</p>
          ) : state === "locked" ? (
            <p className="arena-note">
              {t("quest.locked")} · {t("game.meta.quest", { done: doneCount })}
            </p>
          ) : (
            <div className="arena-mission__go">
              <p>
                {t("quest.goal", {
                  pass: mission.pass,
                  rounds: mission.rounds,
                })}
              </p>
              <button
                type="button"
                className="arena-btn arena-btn--primary"
                onClick={startMission}
              >
                <span className="arena-btn__icon">{ICONS.play}</span>
                {t("quest.start")}
              </button>
            </div>
          )}

          {doneCount === QUEST_MISSIONS.length ? (
            <p className="arena-note">{t("quest.allDone")}</p>
          ) : null}

          <div className="arena-badges">
            <span className="arena-badges__label">{t("quest.badges")}</span>
            <ul>
              {QUEST_MISSIONS.map((m) => (
                <li
                  key={m.id}
                  className={clsx(
                    "arena-badge",
                    quest.badges.includes(m.id) && "is-earned",
                  )}
                  title={t(`quest.m.${m.id}`)}
                >
                  <span aria-hidden="true">
                    {m.id === "boss" ? ICONS.boss : ICONS.check}
                  </span>
                  <span className="sr-only">
                    {t(`quest.m.${m.id}`)}:{" "}
                    {quest.badges.includes(m.id)
                      ? t("quest.complete")
                      : t("quest.locked")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {mission.id === "boss" && state !== "locked" && !playing ? (
        <BossBattle
          key={runKey}
          onEnd={(won) => (won ? setQuest(completeMission("boss")) : null)}
        />
      ) : null}
    </div>
  );
}

export default TradingQuest;
