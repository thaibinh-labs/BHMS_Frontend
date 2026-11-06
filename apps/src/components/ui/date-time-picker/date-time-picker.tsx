import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { InputField } from '@/components/ui/form/input-field';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { WheelPickerWrapper } from '@/components/ui/wheel-picker';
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

const dayLabel = (date: Date) =>
  new Intl.DateTimeFormat('vi-VN', {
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

/** A local wall-clock value. Timezone conversion belongs to the caller. */
export const DateTimePicker = ({
  label,
  name,
  value,
  onValueChange,
  error,
  disabled = false,
  timeZone,
}: {
  label: string;
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  timeZone?: string;
}) => {
  const id = React.useId();
  const wheels = React.useRef<{
    hour: TimeWheelHandle | null;
    minute: TimeWheelHandle | null;
  }>({ hour: null, minute: null });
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

  const chooseCurrent = (now: boolean) => {
    const clock = clockIn(timeZone);
    setActive(clock.date);
    setMode('days');
    setPanel('date');
    setFocusDay(true);
    onValueChange(
      `${dayKey(clock.date)}T${now ? clock.time : value.slice(11) || '00:00'}`,
    );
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

  return (
    <div className="relative min-w-0">
      <InputField
        id={id}
        label={label}
        name={name}
        type="datetime-local"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        error={error}
        disabled={disabled}
        className="min-h-11 pr-12 [&::-webkit-calendar-picker-indicator]:hidden"
      />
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
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label={`Chọn ${label.toLocaleLowerCase('vi-VN')}`}
            className="absolute right-0 top-7 before:pointer-events-none before:absolute before:inset-1 before:rounded-control before:transition-colors hover:bg-transparent hover:before:bg-secondary"
          >
            <CalendarDays aria-hidden="true" className="relative size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="max-h-[var(--radix-popover-content-available-height)] w-[468px] max-w-[calc(100vw-1rem)] overflow-y-auto p-2"
          aria-label={`Chọn ${label.toLocaleLowerCase('vi-VN')}`}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            setFocusDay(true);
          }}
        >
          <div
            role="tablist"
            aria-label="Chọn ngày hoặc giờ"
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
                variant={panel === tab ? 'secondary' : 'ghost'}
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
                {tab === 'date' ? 'Ngày' : 'Giờ'}
              </Button>
            ))}
          </div>
          <div className="grid min-w-0 sm:grid-cols-[minmax(0,1fr)_8rem] sm:gap-2">
            <div
              id={`${id}-date-panel`}
              role="tabpanel"
              aria-label="Chọn ngày"
              className={cn('min-w-0 sm:block', panel !== 'date' && 'hidden')}
            >
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={
                    mode === 'years'
                      ? '12 năm trước'
                      : mode === 'months'
                        ? 'Năm trước'
                        : 'Tháng trước'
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
                    variant="ghost"
                    className="min-h-11 px-2"
                    aria-label="Chọn tháng"
                    onClick={() => {
                      setMode('months');
                      setFocusChoice(true);
                    }}
                  >
                    Tháng {month + 1}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11 px-2"
                    aria-label="Chọn năm"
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
                    : `Tháng ${month + 1}, ${year}`}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={
                    mode === 'years'
                      ? '12 năm sau'
                      : mode === 'months'
                        ? 'Năm sau'
                        : 'Tháng sau'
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
                  aria-label={mode === 'months' ? 'Chọn tháng' : 'Chọn năm'}
                >
                  {mode === 'years' && (
                    <p className="col-span-3 text-center text-sm text-muted-foreground">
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
                        variant={current ? 'default' : 'ghost'}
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
                        {mode === 'months' ? `Tháng ${index + 1}` : nextYear}
                      </Button>
                    );
                  })}
                </div>
              )}
              {mode === 'days' && (
                <div ref={grid} role="grid" aria-labelledby={`${id}-month`}>
                  <div role="row" className="grid grid-cols-7">
                    {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => (
                      <span
                        key={day}
                        role="columnheader"
                        className="py-2 text-center text-xs text-muted-foreground"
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
                              aria-label={dayLabel(date)}
                              aria-current={
                                dayKey(date) === dayKey(today)
                                  ? 'date'
                                  : undefined
                              }
                              tabIndex={day === active.getUTCDate() ? 0 : -1}
                              className={cn(
                                'flex min-h-11 w-full items-center justify-center rounded-control text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                                chosen
                                  ? 'bg-primary text-primary-foreground hover:bg-primary-hover'
                                  : 'hover:bg-secondary',
                                !chosen &&
                                  dayKey(date) === dayKey(today) &&
                                  'font-semibold ring-1 ring-inset ring-primary',
                              )}
                              onClick={() => {
                                setActive(date);
                                onValueChange(
                                  `${dayKey(date)}T${value.slice(11) || '00:00'}`,
                                );
                              }}
                              onKeyDown={(event) => {
                                const delta = {
                                  ArrowLeft: -1,
                                  ArrowRight: 1,
                                  ArrowUp: -7,
                                  ArrowDown: 7,
                                }[event.key];

                                if (delta !== undefined) {
                                  event.preventDefault();
                                  move(dateAt(year, month, day + delta));
                                } else if (
                                  event.key === 'Home' ||
                                  event.key === 'End'
                                ) {
                                  event.preventDefault();
                                  move(
                                    dateAt(
                                      year,
                                      month,
                                      day +
                                        (event.key === 'Home'
                                          ? -weekday
                                          : 6 - weekday),
                                    ),
                                  );
                                } else if (
                                  event.key === 'PageUp' ||
                                  event.key === 'PageDown'
                                ) {
                                  event.preventDefault();
                                  const nextMonth =
                                    month +
                                    (event.key === 'PageUp' ? -1 : 1) *
                                      (event.shiftKey ? 12 : 1);
                                  move(
                                    dateAt(
                                      year,
                                      nextMonth,
                                      Math.min(
                                        day,
                                        dateAt(
                                          year,
                                          nextMonth + 1,
                                          0,
                                        ).getUTCDate(),
                                      ),
                                    ),
                                  );
                                }
                              }}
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
            <div
              id={`${id}-time-panel`}
              role="tabpanel"
              aria-label="Chọn giờ"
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
                  label="Giờ (24 giờ)"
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
                  label="Phút"
                  value={value.slice(14, 16) || '00'}
                  count={60}
                  disabled={!selected}
                  change={(next) => changeTime('minute', next)}
                />
              </WheelPickerWrapper>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2">
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 px-2"
              onClick={() => chooseCurrent(false)}
            >
              Hôm nay
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 px-2"
              onClick={() => chooseCurrent(true)}
            >
              Bây giờ
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => {
                flushWheels();
                setOpen(false);
              }}
            >
              Xong
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
