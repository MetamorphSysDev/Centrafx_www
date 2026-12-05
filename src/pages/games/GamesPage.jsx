import { useState } from 'react';
import { useDispatch } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import SelectField from '@/components/forms/SelectField';
import { CANDLE_DIRECTIONS, CANDLE_TIMEFRAMES } from '@/app/constants/app-constants';
import { submitCandlePrediction } from '@/store/features/games/gamesSlice';
import { resolveCopy } from '@/utils/helpers/copy';

const COMING_LATER = ['games.comingLater', 'common.comingSoon', 'common.underDevelopment'];

function GamesPage() {
  const dispatch = useDispatch();
  const [timeframe, setTimeframe] = useState('1m');
  const [direction, setDirection] = useState('above');

  const onPredict = () => {
    dispatch(submitCandlePrediction({ timeframe, direction }));
  };

  return (
    <div className="page">
      <PageHeader title="games.title" />
      <section className="card games-candle">
        <h3>{resolveCopy('games.candleTitle')}</h3>
        <div className="games-candle__controls">
          <SelectField
            label="games.candleTitle"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            options={CANDLE_TIMEFRAMES}
          />
          <SelectField
            label="games.direction.above"
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            options={CANDLE_DIRECTIONS}
          />
        </div>
        <div className="games-candle__actions">
          <Button variant="primary" onClick={onPredict}>
            games.predict
          </Button>
        </div>
      </section>

      <div className="games-coming-grid">
        {COMING_LATER.map((key) => (
          <article key={key} className="card games-coming-card">
            <h4>{resolveCopy(key)}</h4>
            <p className="text-muted">{resolveCopy('games.comingLater')}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default GamesPage;