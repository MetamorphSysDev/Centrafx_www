import { resolveCopy } from '@/utils/helpers/copy';

function TrapButtons({ disabled, onAnswer }) {
  return (
    <div className="predict-row">
      <button
        type="button"
        className="predict predict--up"
        disabled={disabled}
        onClick={() => onAnswer('real')}
      >
        {resolveCopy('games.trap.real')}
      </button>
      <button
        type="button"
        className="predict predict--down"
        disabled={disabled}
        onClick={() => onAnswer('fake')}
      >
        {resolveCopy('games.trap.fake')}
      </button>
    </div>
  );
}

export default TrapButtons;
