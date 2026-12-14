import { useDispatch, useSelector } from 'react-redux';
import Button from '@/components/common/Button';
import { clearEventReminder, setEventReminder } from '@/store/features/calendar/calendarSlice';
import { resolveCopy } from '@/utils/helpers/copy';

const REMINDER_COPY = {
  saving: 'main.reminderSaving',
  set: 'main.reminderOn',
  error: 'main.reminderFailed',
};

/** Toggle a reminder 30 minutes before a calendar event; hidden once the event has started. */
function ReminderButton({ event, size = 'sm' }) {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.calendar.reminders?.[event?.id]);

  if (!event?.id || !event.startsAt || new Date(event.startsAt).getTime() <= Date.now()) return null;

  const isSet = state === 'set';
  const longLabel = resolveCopy(REMINDER_COPY[state] || 'main.remind');
  const showShort = !state;

  const onClick = () => {
    if (state === 'saving') return;
    if (isSet) {
      dispatch(clearEventReminder({ eventId: event.id }));
      return;
    }
    dispatch(setEventReminder({ eventId: event.id, startsAt: event.startsAt }));
  };

  return (
    <span className="reminder" aria-live="polite">
      <Button
        variant="secondary"
        size={size}
        className={isSet ? 'reminder__btn reminder__btn--on' : 'reminder__btn'}
        aria-pressed={isSet}
        aria-label={isSet ? resolveCopy('main.reminderClear') : showShort ? longLabel : undefined}
        title={isSet ? resolveCopy('main.reminderClear') : undefined}
        loading={state === 'saving'}
        onClick={onClick}
      >
        {showShort ? (
          <>
            <span className="reminder__long">{longLabel}</span>
            <span className="reminder__short" aria-hidden="true">
              {resolveCopy('main.remindShort')}
            </span>
          </>
        ) : (
          longLabel
        )}
      </Button>
    </span>
  );
}

export default ReminderButton;
