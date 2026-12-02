import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import { parseBillingResponse, parseId } from './billing-schema';
import {
  meterReadingRowSchema,
  periodOpenSchema,
  periodPageSchema,
  periodSchema,
  readingCorrectSchema,
  readingSheetSchema,
  readingsRecordSchema,
  readingsResultSchema,
  type ReadingCorrect,
  type ReadingRow,
} from './period-contracts';

export const periodsApi = {
  list: async (
    propertyId: string,
    page: number,
    pageSize: number,
    signal?: AbortSignal,
  ) =>
    parseBillingResponse(
      periodPageSchema,
      await api.get<unknown>(
        apiRoutes.billingPeriods.collection(parseId(propertyId)),
        {
          params: { page, pageSize },
          signal,
        },
      ),
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  open: async (propertyId: string, startDate?: string) =>
    parseBillingResponse(
      periodSchema,
      await sendCreate(
        apiRoutes.billingPeriods.collection(parseId(propertyId)),
        periodOpenSchema.parse(startDate ? { startDate } : {}),
      ),
    ),
  sheet: async (propertyId: string, periodId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      readingSheetSchema,
      await api.get<unknown>(
        apiRoutes.billingPeriods.readingSheet(
          parseId(propertyId),
          parseId(periodId),
        ),
        { signal, lossless: true },
      ),
    ),
  /** Valid rows are saved together; each invalid row comes back on its own. */
  record: async (propertyId: string, periodId: string, rows: ReadingRow[]) =>
    parseBillingResponse(
      readingsResultSchema,
      await api.post<unknown>(
        apiRoutes.billingPeriods.readings(
          parseId(propertyId),
          parseId(periodId),
        ),
        readingsRecordSchema.parse({ readings: rows }),
      ),
    ),
  correct: async (
    propertyId: string,
    readingId: string,
    input: ReadingCorrect,
  ) =>
    parseBillingResponse(
      meterReadingRowSchema,
      await api.post<unknown>(
        apiRoutes.meterReadings.correct(
          parseId(propertyId),
          parseId(readingId),
        ),
        readingCorrectSchema.parse(input),
        { lossless: true },
      ),
    ),
};
