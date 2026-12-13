import { parseDate } from '@internationalized/date';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';
import {
  DateField,
  DateInput,
  DateSegment,
  I18nProvider,
  Label,
  Text,
} from 'react-aria-components';

import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { WheelPickerWrapper } from '@/components/ui/wheel-picker';
import { useTranslate, useLanguage } from '@/lib/i18n/instance';
import { locales, type Language } from '@/lib/i18n/language';
import { cn } from '@/utils/cn';

import { TimeWheel, type TimeWheelHandle } from './time-wheel';

const dayKey = (date: Date) => date.toISOString().slice(0, 10);

const dateAt = (year: number, month: number, day: number) => {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);

  return date;
};

const readDay = (value: string) => {
  const key = value.slice(0, 10);
  const date = new Date(`${key}T00:00:00Z`);

  return /^\d{4}-\d{2}-\d{2}$/.test(key) &&
    Number.isFinite(date.getTime()) &&
    dayKey(date) === key
    ? date
    : null;
};

const dayLabel = (date: Date, language: Language) =>
  new Intl.DateTimeFormat(locales[language], {
    dateStyle: 'full',
    timeZone: 'UTC',
  }).format(date);

const clockIn = (timeZone?: string) => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());

  const part = (type: string) =>
    Number(parts.find((item) => item.type === type)?.value);

  return {
    date: dateAt(part('year'), part('month') - 1, part('day')),
    time: `${String(part('hour')).padStart(2, '0')}:${String(part('minute')).padStart(2, '0')}`,
  };
};

type PickerProps = {
  label: string;
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
  /** One line under the field; an error takes its place. */
  description?: React.ReactNode;
  disabled?: boolean;
  timeZone?: string;
  onBlur?: () => void;
  /** Keeps the label for assistive technology only, for a field that sits in a toolbar row. */
  hideLabel?: boolean;
};

/** A local wall-clock value. Timezone conversion belongs to the caller. */
export const DateTimePicker = (props: PickerProps) => (
  <CalendarPicker {...props} />
);

/** A calendar date, `YYYY-MM-DD`. `max` (same format) disables later days. */
export const DatePicker = (props: PickerProps & { max?: string }) => (
  <CalendarPicker {...props} dateOnly />
);

const CalendarPicker = ({
  label,
  name,
  value,
  onValueChange,
  error,
  description,
  disabled = false,
  timeZone,
  onBlur,
  dateOnly = false,
  max,
  hideLabel = false,
}: PickerProps & { dateOnly?: boolean; max?: string }) => {
  const t = useTranslate();
  const language = useLanguage();

  const id = React.useId();
  const wheels = React.useRef<{
    hour: TimeWheelHandle | null;
    minute: TimeWheelHandle | null;
  }>({ hour: null, minute: null });
  const wrapper = React.useRef<HTMLDivElement>(null);
  // The segments are not form controls, so a disabled fieldset does not reach them.
  const [locked, setLocked] = React.useState(false);
  React.useEffect(() => {
    const node = wrapper.current;
    if (!node) return;
    const check = () => setLocked(Boolean(node.closest('fieldset[disabled]')));
    const watcher = new MutationObserver(check);

    check();
    for (
      let set = node.closest('fieldset');
      set;
      set = set.parentElement?.closest('fieldset') ?? null
    )
      watcher.observe(set, { attributes: true, attributeFilter: ['disabled'] });

    return () => watcher.disconnect();
  }, []);
  const [open, setOpen] = React.useState(false);
  const [panel, setPanel] = React.useState<'date' | 'time'>('date');
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = React.useState(
    () => readDay(value) ?? clockIn(timeZone).date,
  );
  const [mode, setMode] = React.useState<'days' | 'months' | 'years'>('days');
  const [yearPage, setYearPage] = React.useState(2020);
  const grid = React.useRef<HTMLDivElement>(null);
  const choices = React.useRef<HTMLDivElement>(null);
  const [focusChoice, setFocusChoice] = React.useState(false);
  const [focusDay, setFocusDay] = React.useState(false);

  const selected = readDay(value);

  React.useEffect(() => {
    if (focusChoice && mode !== 'days') {
      choices.current
        ?.querySelector<HTMLButtonElement>('[data-current="true"]')
        ?.focus();
      setFocusChoice(false);
    }
  }, [focusChoice, mode, yearPage]);

  const today = clockIn(timeZone).date;
  const year = active.getUTCFullYear();
  const month = active.getUTCMonth();
  const first = dateAt(year, month, 1);
  const offset = (first.getUTCDay() + 6) % 7;
  const count = dateAt(year, month + 1, 0).getUTCDate();
  const weeks = Math.ceil((offset + count) / 7);

  React.useEffect(() => {
    if (open && focusDay) {
      grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
      setFocusDay(false);
    }
  }, [open, active, focusDay]);

  const move = (next: Date) => {
    if (next.getUTCFullYear() < 1 || next.getUTCFullYear() > 9999) return;
    setActive(next);
    setFocusDay(true);
  };

  const browse = (nextYear: number, nextMonth: number) => {
    const next = dateAt(
      nextYear,
      nextMonth,
      Math.min(
        active.getUTCDate(),
        dateAt(nextYear, nextMonth + 1, 0).getUTCDate(),
      ),
    );
    if (next.getUTCFullYear() >= 1 && next.getUTCFullYear() <= 9999)
      setActive(next);
  };

  const navigateMonth = (delta: number) => {
    if (mode === 'years')
      setYearPage((page) => Math.max(0, Math.min(9996, page + delta * 12)));
    else if (mode === 'months') browse(year + delta, month);
    else browse(year, month + delta);
  };

  // A date-only value has no time part; a date-time value keeps its wall-clock time.
  const withDay = (date: Date, time = value.slice(11) || '00:00') =>
    dateOnly ? dayKey(date) : `${dayKey(date)}T${time}`;
  const afterMax = (date: Date) => Boolean(max && dayKey(date) > max);

  const chooseCurrent = (now: boolean) => {
    const clock = clockIn(timeZone);
    setActive(clock.date);
    setMode('days');
    setPanel('date');
    setFocusDay(true);
    onValueChange(withDay(clock.date, now ? clock.time : undefined));
    // Choosing a day finishes a date-only pick.
    if (dateOnly) setOpen(false);
  };

  const changeTime = (part: 'hour' | 'minute', next: string) => {
    if (selected)
      onValueChange(
        `${dayKey(selected)}T${part === 'hour' ? next : value.slice(11, 13) || '00'}:${part === 'minute' ? next : value.slice(14, 16) || '00'}`,
      );
  };

  const flushWheels = () => {
    if (!selected) return;
    const next = `${dayKey(selected)}T${wheels.current.hour?.getValue() ?? value.slice(11, 13)}:${wheels.current.minute?.getValue() ?? value.slice(14, 16)}`;
    if (next !== value) onValueChange(next);
  };

  const handleDayKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    day: number,
    weekday: number,
  ) => {
    const delta = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }[event.key];

    if (delta !== undefined) {
      event.preventDefault();
      move(dateAt(year, month, day + delta));
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      move(
        dateAt(
          year,
          month,
          day + (event.key === 'Home' ? -weekday : 6 - weekday),
        ),
      );
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const nextMonth =
        month + (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
      move(
        dateAt(
          year,
          nextMonth,
          Math.min(day, dateAt(year, nextMonth + 1, 0).getUTCDate()),
        ),
      );
    }
  };

  return (
    <div ref={wrapper} className="relative min-w-0">
      {dateOnly ? (
        <I18nProvider locale={language === 'vi' ? 'vi-VN' : 'en-GB'}>
          <DateField
            id={id}
            name={name}
            granularity="day"
            shouldForceLeadingZeros
            className="grid min-w-0 content-start gap-2"
            value={selected ? parseDate(dayKey(selected)) : null}
            maxValue={max ? parseDate(max) : undefined}
            onChange={(next) => onValueChange(next ? next.toString() : '')}
            onBlur={onBlur}
            isDisabled={disabled || locked}
            isInvalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
          >
            <Label className={hideLabel ? 'sr-only' : 'text-body font-medium'}>
              {label}
            </Label>
            <DateInput className="flex h-control min-h-11 w-full items-center rounded-control border border-input bg-input-surface pl-3 pr-12 text-body text-foreground transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background data-[disabled]:cursor-not-allowed data-[invalid]:border-destructive data-[disabled]:opacity-50">
              {(segment) => (
                <DateSegment
                  segment={segment}
                  className="rounded px-0.5 tabular-nums caret-transparent outline-none data-[focused]:bg-accent data-[focused]:text-accent-foreground data-[placeholder]:text-muted-foreground"
                />
              )}
            </DateInput>
            {!error && description && (
              <Text
                slot="description"
                className="text-body text-muted-foreground"
              >
                {description}
              </Text>
            )}
            <FieldError id={`${id}-error`} message={error} />
          </DateField>
        </I18nProvider>
      ) : (
        <InputField
          id={id}
          label={label}
          name={name}
          type="datetime-local"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onBlur={onBlur}
          error={error}
          description={error ? undefined : description}
          disabled={disabled}
          className="min-h-11 pr-12 [&::-webkit-calendar-picker-indicator]:hidden"
        />
      )}
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (!next) flushWheels();

          if (next) {
            setActive(readDay(value) ?? clockIn(timeZone).date);
            setMode('days');
            setPanel('date');
          }

          setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="tertiary"
            size="icon"
            disabled={disabled}
            aria-label={t('common:selectValue', {
              v0: label.toLocaleLowerCase('vi-VN'),
            })}
            className={cn(
              'absolute right-0 before:pointer-events-none before:absolute before:inset-1 before:rounded-control before:transition-colors hover:bg-transparent hover:before:bg-secondary',
              hideLabel ? 'top-0' : 'top-7',
            )}
          >
            <CalendarDays aria-hidden="true" className="relative size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className={cn(
            'max-h-[var(--radix-popover-content-available-height)] max-w-[calc(100vw-1rem)] overflow-y-auto p-2',
            dateOnly ? 'w-[340px]' : 'w-[468px]',
          )}
          aria-label={t('common:selectValue', {
            v0: label.toLocaleLowerCase('vi-VN'),
          })}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            setFocusDay(true);
          }}
        >
          {!dateOnly && (
            <div
              role="tablist"
              aria-label={t('common:selectDateOrTime')}
              className="mb-2 grid grid-cols-2 gap-1 border-b pb-2 sm:hidden"
            >
              {(['date', 'time'] as const).map((tab, index) => (
                <Button
                  key={tab}
                  ref={(node) => {
                    tabs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-${tab}-tab`}
                  aria-controls={`${id}-${tab}-panel`}
                  aria-selected={panel === tab}
                  tabIndex={panel === tab ? 0 : -1}
                  variant={panel === tab ? 'secondary' : 'tertiary'}
                  className="min-h-11"
                  onClick={() => {
                    flushWheels();
                    setPanel(tab);
                  }}
                  onKeyDown={(event) => {
                    if (
                      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(
                        event.key,
                      )
                    ) {
                      event.preventDefault();
                      const next =
                        event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? 1
                            : 1 - index;
                      flushWheels();
                      setPanel(next === 0 ? 'date' : 'time');
                      tabs.current[next]?.focus();
                    }
                  }}
                >
                  {tab === 'date' ? t('common:date') : t('common:hour')}
                </Button>
              ))}
            </div>
          )}
          <div
            className={cn(
              'grid min-w-0',
              !dateOnly && 'sm:grid-cols-[minmax(0,1fr)_8rem] sm:gap-2',
            )}
          >
            <div
              id={`${id}-date-panel`}
              role="tabpanel"
              aria-label={t('common:selectDate')}
              className={cn('min-w-0 sm:block', panel !== 'date' && 'hidden')}
            >
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="tertiary"
                  size="icon"
                  aria-label={
                    mode === 'years'
                      ? t('common:previous12Years')
                      : mode === 'months'
                        ? t('common:previousYear')
                        : t('common:previousMonth')
                  }
                  disabled={
                    mode === 'years'
                      ? yearPage === 0
                      : year === 1 && (mode === 'months' || month === 0)
                  }
                  onClick={() => navigateMonth(-1)}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </Button>
                <div className="flex min-w-0 gap-1">
                  <Button
                    type="button"
                    variant="tertiary"
                    className="min-h-11 px-2"
                    aria-label={t('common:selectMonth')}
                    onClick={() => {
                      setMode('months');
                      setFocusChoice(true);
                    }}
                  >
                    {t('common:monthValue', { v0: month + 1 })}
                  </Button>
                  <Button
                    type="button"
                    variant="tertiary"
                    className="min-h-11 px-2"
                    aria-label={t('common:selectYear')}
                    onClick={() => {
                      setYearPage(Math.floor(year / 12) * 12);
                      setMode('years');
                      setFocusChoice(true);
                    }}
                  >
                    {year}
                  </Button>
                </div>
                <p id={`${id}-month`} aria-live="polite" className="sr-only">
                  {mode === 'years'
                    ? `${yearPage}–${yearPage + 11}`
                    : t('common:monthValueValue', { v0: month + 1, v1: year })}
                </p>
                <Button
                  type="button"
                  variant="tertiary"
                  size="icon"
                  aria-label={
                    mode === 'years'
                      ? t('common:next12Years')
                      : mode === 'months'
                        ? t('common:nextYear')
                        : t('common:nextMonth')
                  }
                  disabled={
                    mode === 'years'
                      ? yearPage + 12 > 9999
                      : year === 9999 && (mode === 'months' || month === 11)
                  }
                  onClick={() => navigateMonth(1)}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </div>
              {mode !== 'days' && (
                <div
                  ref={choices}
                  className="grid grid-cols-3 gap-2 py-2"
                  role="group"
                  aria-label={
                    mode === 'months'
                      ? t('common:selectMonth')
                      : t('common:selectYear')
                  }
                >
                  {mode === 'years' && (
                    <p className="col-span-3 text-center text-body text-muted-foreground">
                      {yearPage}–{yearPage + 11}
                    </p>
                  )}
                  {Array.from({ length: 12 }, (_, index) => {
                    const current =
                      mode === 'months'
                        ? index === month
                        : yearPage + index === year;
                    const nextYear = yearPage + index;

                    return (
                      <Button
                        key={index}
                        type="button"
                        variant={current ? 'primary' : 'tertiary'}
                        className="min-h-11"
                        data-current={
                          current ||
                          (mode === 'years' &&
                            (year < yearPage || year > yearPage + 11) &&
                            index === 0)
                        }
                        disabled={
                          mode === 'years' && (nextYear < 1 || nextYear > 9999)
                        }
                        aria-pressed={current}
                        onClick={() => {
                          if (mode === 'months') {
                            browse(year, index);
                            setMode('days');
                            setFocusDay(true);
                          } else {
                            browse(nextYear, month);
                            setMode('months');
                            setFocusChoice(true);
                          }
                        }}
                      >
                        {mode === 'months'
                          ? t('common:monthValue', { v0: index + 1 })
                          : nextYear}
                      </Button>
                    );
                  })}
                </div>
              )}
              {mode === 'days' && (
                <div ref={grid} role="grid" aria-labelledby={`${id}-month`}>
                  <div role="row" className="grid grid-cols-7">
                    {Array.from({ length: 7 }, (_, index) =>
                      new Intl.DateTimeFormat(locales[language], {
                        weekday: 'short',
                        timeZone: 'UTC',
                      }).format(new Date(Date.UTC(2026, 0, 5 + index))),
                    ).map((day) => (
                      <span
                        key={day}
                        role="columnheader"
                        className="py-2 text-center text-metadata text-muted-foreground"
                      >
                        {day}
                      </span>
                    ))}
                  </div>
                  {Array.from({ length: weeks }, (_, week) => (
                    <div key={week} role="row" className="grid grid-cols-7">
                      {Array.from({ length: 7 }, (_, weekday) => {
                        const day = week * 7 + weekday - offset + 1;
                        if (day < 1 || day > count)
                          return <div key={weekday} role="gridcell" />;
                        const date = dateAt(year, month, day);
                        const chosen = Boolean(
                          selected && dayKey(selected) === dayKey(date),
                        );

                        return (
                          <div
                            key={weekday}
                            role="gridcell"
                            aria-selected={chosen}
                          >
                            <button
                              type="button"
                              aria-label={dayLabel(date, language)}
                              aria-current={
                                dayKey(date) === dayKey(today)
                                  ? 'date'
                                  : undefined
                              }
                              tabIndex={day === active.getUTCDate() ? 0 : -1}
                              disabled={afterMax(date)}
                              className={cn(
                                'flex min-h-11 w-full items-center justify-center rounded-control text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                                chosen
                                  ? 'bg-primary text-primary-foreground hover:bg-primary-hover'
                                  : 'hover:bg-secondary',
                                'disabled:pointer-events-none disabled:text-muted-foreground disabled:opacity-50',
                                !chosen &&
                                  dayKey(date) === dayKey(today) &&
                                  'font-semibold ring-1 ring-inset ring-primary',
                              )}
                              onClick={() => {
                                setActive(date);
                                onValueChange(withDay(date));
                                if (dateOnly) setOpen(false);
                              }}
                              onKeyDown={(event) =>
                                handleDayKeyDown(event, day, weekday)
                              }
                            >
                              {day}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {!dateOnly && (
              <div
                id={`${id}-time-panel`}
                role="tabpanel"
                aria-label={t('common:selectTime')}
                className={cn(
                  'min-w-0 sm:flex sm:items-center sm:border-l sm:pl-2',
                  panel !== 'time' && 'hidden',
                )}
              >
                <WheelPickerWrapper className="gap-2 rounded-none border-0 bg-transparent p-0 pt-3 sm:pt-0">
                  <TimeWheel
                    refreshKey={panel}
                    ref={(wheel) => {
                      wheels.current.hour = wheel;
                    }}
                    label={t('common:hour24Hour')}
                    value={value.slice(11, 13) || '00'}
                    count={24}
                    disabled={!selected}
                    change={(next) => changeTime('hour', next)}
                  />
                  <TimeWheel
                    refreshKey={panel}
                    ref={(wheel) => {
                      wheels.current.minute = wheel;
                    }}
                    label={t('common:minute')}
                    value={value.slice(14, 16) || '00'}
                    count={60}
                    disabled={!selected}
                    change={(next) => changeTime('minute', next)}
                  />
                </WheelPickerWrapper>
              </div>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2">
            <Button
              type="button"
              variant="tertiary"
              className="min-h-11 px-2"
              onClick={() => chooseCurrent(false)}
            >
              {t('common:today')}
            </Button>
            {!dateOnly && (
              <Button
                type="button"
                variant="tertiary"
                className="min-h-11 px-2"
                onClick={() => chooseCurrent(true)}
              >
                {t('common:now')}
              </Button>
            )}
            <Button
              action="done"
              type="button"
              variant="secondary"
              className="min-h-11"
              onClick={() => {
                flushWheels();
                setOpen(false);
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
