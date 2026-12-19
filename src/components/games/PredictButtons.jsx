import { resolveCopy } from '@/utils/helpers/copy';

function PredictButtons({ disabled, onPredict }) {
  return (
    <div className="predict-row">
      <button
        type="button"
        className="predict predict--up"
        disabled={disabled}
        onClick={() => onPredict('bullish')}
      >
        {resolveCopy('games.direction.bullish')}
      </button>
      <button
        type="button"
        className="predict predict--down"
        disabled={disabled}
        onClick={() => onPredict('bearish')}
      >
        {resolveCopy('games.direction.bearish')}
      </button>
    </div>
  );
}

export default PredictButtons;
