import { t } from "./copy";
import { ICONS } from "./icons";
import {
  FEATURED_IDS,
  safeImage,
  SAMPLE_CARDS,
  saveArenaSettings,
  useArenaSettings,
} from "./banner";
import { ArenaChatCard, ArenaChatStrip, ArenaHomeCard } from "./ArenaBanner";

const CARD_TYPES = ["weekly", "monthly", "boss"];

/** Admin switches for the Arena banners, with a live preview of each surface. */
function ArenaAdmin() {
  const settings = useArenaSettings();
  const update = (patch) => saveArenaSettings({ ...settings, ...patch });
  const imageInvalid = settings.image && !safeImage(settings.image);

  return (
    <details className="plane arena-admin">
      <summary className="arena-admin__summary">
        <span className="arena-admin__titles">
          <h2 className="arena-section-title">{t("admin.title")}</h2>
          <span className="arena-note">{t("admin.dek")}</span>
        </span>
        <span className="arena-points__chev" aria-hidden="true">
          {ICONS.chevron}
        </span>
      </summary>
      <div className="arena-admin__inner">
        <div className="arena-admin__form">
          <label className="arena-switch">
            <input
              type="checkbox"
              checked={settings.on}
              onChange={(e) => update({ on: e.target.checked })}
            />
            <span className="arena-switch__track" aria-hidden="true" />
            <span>{t("admin.on")}</span>
          </label>

          <label className="arena-field">
            <span className="arena-field__label">{t("admin.featured")}</span>
            <select
              className="arena-input"
              value={settings.featured}
              onChange={(e) => update({ featured: e.target.value })}
            >
              {FEATURED_IDS.map((id) => (
                <option key={id} value={id}>
                  {t(`admin.featured.${id}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="arena-field">
            <span className="arena-field__label">{t("admin.image")}</span>
            <input
              className="arena-input"
              type="url"
              inputMode="url"
              dir="ltr"
              placeholder="https://"
              value={settings.image}
              aria-invalid={imageInvalid ? "true" : "false"}
              aria-describedby="arena-admin-image-hint"
              onChange={(e) => update({ image: e.target.value })}
            />
            <span
              id="arena-admin-image-hint"
              className={imageInvalid ? "arena-error" : "arena-field__hint"}
            >
              {t("admin.imageHint")}
            </span>
          </label>

          <fieldset className="arena-admin__cards">
            <legend className="arena-field__label">{t("admin.cards")}</legend>
            {CARD_TYPES.map((id) => (
              <label key={id} className="arena-check">
                <input
                  type="checkbox"
                  checked={settings.cards[id]}
                  onChange={(e) =>
                    update({
                      cards: { ...settings.cards, [id]: e.target.checked },
                    })
                  }
                />
                <span>{t(`admin.card.${id}`)}</span>
              </label>
            ))}
          </fieldset>
          <p className="arena-note">{t("admin.note")}</p>
        </div>

        <div className="arena-admin__preview" aria-label={t("admin.preview")}>
          <h3 className="arena-admin__label">{t("admin.preview.home")}</h3>
          {settings.on ? (
            <ArenaHomeCard
              audience="client"
              panel={false}
              className="arena-banner--framed"
            />
          ) : (
            <p className="arena-note">—</p>
          )}
          <h3 className="arena-admin__label">{t("admin.preview.strip")}</h3>
          {settings.on ? (
            <ArenaChatStrip preview />
          ) : (
            <p className="arena-note">—</p>
          )}
          <h3 className="arena-admin__label">{t("admin.preview.cards")}</h3>
          <div className="arena-admin__cardlist">
            {SAMPLE_CARDS.filter((card) => settings.cards[card.type]).map(
              (card) => (
                <ArenaChatCard key={card.type} card={card} />
              ),
            )}
          </div>
        </div>
      </div>
    </details>
  );
}

export default ArenaAdmin;
