import { apiRoutes as routes } from '@/lib/api-routes';
import { describeOpenApiContract } from '@/testing/openapi-contract';

import {
  policySeriesSchema,
  policyVersionSchema,
  serviceChangedSchema,
  serviceCreateSchema,
  serviceRenameSchema,
  serviceSchema,
  seriesCreateSchema,
  seriesRenameSchema,
  versionCancelSchema,
  versionCreateSchema,
  versionOnlySchema,
  versionUpdateSchema,
} from './billing-contracts';
import {
  meterChangedSchema,
  meterCreateSchema,
  meterPageSchema,
  meterReplaceSchema,
  meterSchema,
  meterSearchSchema,
  meterStatusSchema,
  meterUpdateSchema,
} from './meter-contracts';
import {
  meterReadingRowSchema,
  periodOpenSchema,
  periodPageSchema,
  periodSchema,
  readingCorrectSchema,
  readingSheetSchema,
  readingsRecordSchema,
  readingsResultSchema,
} from './period-contracts';

const property = '/api/v1/properties/{propertyId}';
const p = '{propertyId}',
  service = '{serviceId}',
  series = '{seriesId}',
  version = '{versionId}',
  meter = '{meterId}',
  period = '{billingPeriodId}',
  reading = '{meterReadingId}';

/**
 * Every billing route the module calls. The charge, usage and reading-list routes are
 * listed by path until their screens bring adapters and schemas.
 */
describeOpenApiContract('billing', {
  operations: [
    ['post', `${property}/billing-periods/{billingPeriodId}/usages`, '201'],
    [
      'post',
      `${property}/billing-periods/{billingPeriodId}/usages/{serviceUsageId}/correct`,
      '201',
    ],
    ['get', `${property}/billing-periods/{billingPeriodId}/charges`, '200'],
    ['post', `${property}/billing-periods/{billingPeriodId}/finalize`, '200'],
    ['get', `${property}/finalized-charges`, '200'],
    ['post', `${property}/meter-readings/search`, '200'],
    ['post', routes.billingPeriods.collection(p), '201'],
    ['get', routes.billingPeriods.collection(p), '200'],
    ['get', routes.billingPeriods.readingSheet(p, period), '200'],
    ['post', routes.billingPeriods.readings(p, period), '200'],
    ['post', routes.meterReadings.correct(p, reading), '201'],
    ['post', routes.meters.collection(p), '201'],
    ['post', routes.meters.search(p), '200'],
    ['get', routes.meters.detail(p, meter), '200'],
    ['put', routes.meters.detail(p, meter), '200'],
    ['put', routes.meters.status(p, meter), '200'],
    ['post', routes.meters.replace(p, meter), '201'],
    ['post', routes.services.collection(p), '201'],
    ['get', routes.services.collection(p), '200'],
    ['put', routes.services.detail(p, service), '200'],
    ['post', routes.services.series(p, service), '201'],
    ['put', routes.services.seriesDetail(p, service, series), '200'],
    ['post', routes.services.seriesDefault(p, service, series), '200'],
    ['post', routes.services.versions(p, service, series), '201'],
    ['put', routes.services.version(p, service, version), '200'],
    ['post', routes.services.publish(p, service, version), '200'],
    ['post', routes.services.cancel(p, service, version), '200'],
  ],
  requests: [
    ['CreateServiceRequest', serviceCreateSchema],
    ['UpdateServiceRequest', serviceRenameSchema],
    ['CreatePolicySeriesRequest', seriesCreateSchema],
    ['UpdatePolicySeriesRequest', seriesRenameSchema],
    ['ContractVersionRequest', versionOnlySchema],
    ['PolicyVersionRequest', versionCreateSchema],
    ['UpdatePolicyVersionRequest', versionUpdateSchema],
    ['CancelPolicyVersionRequest', versionCancelSchema],
    ['CreateMeterRequest', meterCreateSchema],
    ['UpdateMeterRequest', meterUpdateSchema],
    ['MeterStatusRequest', meterStatusSchema],
    ['ReplaceMeterRequest', meterReplaceSchema],
    ['SearchMetersRequest', meterSearchSchema],
    ['OpenBillingPeriodRequest', periodOpenSchema],
    ['RecordPeriodicReadingsRequest', readingsRecordSchema],
    ['CorrectMeterReadingRequest', readingCorrectSchema],
  ],
  responses: [
    ['ServiceResponse', serviceSchema],
    ['PolicySeriesResponse', policySeriesSchema],
    ['PolicyVersionResponse', policyVersionSchema],
    ['ServiceChangedResponse', serviceChangedSchema],
    ['MeterChangedResponse', meterChangedSchema],
    ['PageResponseOfMeterSummaryResponse', meterPageSchema],
    ['MeterResponse', meterSchema],
    ['BillingPeriodResponse', periodSchema],
    ['PageResponseOfBillingPeriodResponse', periodPageSchema],
    ['ReadingSheetResponse', readingSheetSchema],
    ['PeriodicReadingsResultResponse', readingsResultSchema],
    ['MeterReadingRowResponse', meterReadingRowSchema],
  ],
});
