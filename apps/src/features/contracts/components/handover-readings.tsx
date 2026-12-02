import * as React from 'react';

import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';

import type {
  HandoverMeter,
  HandoverReadingInput,
} from '../api/contract-contracts';
import { useContractFormat } from '../lib/use-contract-format';

export type HandoverValues = Record<string, string>;

/**
 * Checks one typed value per Meter. Only the shape and the lower bound are checked here;
 * the server decides against the full reading history.
 */
export const checkHandoverReadings = (
  meters: readonly HandoverMeter[],
  values: HandoverValues,
  t: ReturnType<typeof useTranslate>,
): { readings: HandoverReadingInput[]; errors: HandoverValues } => {
  const errors: HandoverValues = {};
  const readings: HandoverReadingInput[] = [];

  for (const meter of meters) {
    const text = (values[meter.meterId] ?? '').trim();
    if (!text) errors[meter.meterId] = t('contracts:readingRequired');
    else if (!/^\d+$/.test(text))
      errors[meter.meterId] = t('contracts:readingMustBeAWholeNumber');
    else if (meter.latestValue !== null && Number(text) < meter.latestValue)
      errors[meter.meterId] = t('contracts:readingBelowLatest', {
        v0: meter.latestValue,
      });
    else readings.push({ meterId: meter.meterId, value: Number(text) });
  }

  return { readings, errors };
};

/** One input per Meter the move-in or move-out needs, with its previous reading. */
export const HandoverReadingFields = ({
  meters,
  values,
  errors,
  serverError,
  onChange,
}: {
  meters: readonly HandoverMeter[];
  values: HandoverValues;
  errors: HandoverValues;
  serverError?: string;
  onChange: (meterId: string, value: string) => void;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  if (meters.length === 0) return null;

  return (
    <fieldset className="space-y-2">
      <legend className="text-body font-medium">
        {t('contracts:meterReadings')}
      </legend>
      <p className="text-metadata text-muted-foreground">
        {t('contracts:meterReadingsHint')}
      </p>
      {meters.map((meter) => {
        const label = t('contracts:meterReadingLabel', {
          v0: meter.code,
          v1: meter.unit,
        });
        const error = errors[meter.meterId];

        return (
          <label key={meter.meterId} className="block space-y-1 text-body">
            <span>{label}</span>
            <Input
              inputMode="numeric"
              aria-label={label}
              value={values[meter.meterId] ?? ''}
              aria-invalid={Boolean(error) || undefined}
              onChange={(event) => onChange(meter.meterId, event.target.value)}
            />
            {meter.latestValue !== null && meter.latestReadingDate && (
              <span className="block text-metadata text-muted-foreground">
                {t('contracts:latestMeterReading', {
                  v0: meter.latestValue,
                  v1: format.date(meter.latestReadingDate),
                })}
              </span>
            )}
            {error && (
              <span
                role="alert"
                className="block text-metadata text-destructive"
              >
                {error}
              </span>
            )}
          </label>
        );
      })}
      {serverError && (
        <p role="alert" className="text-metadata text-destructive">
          {serverError}
        </p>
      )}
    </fieldset>
  );
};
