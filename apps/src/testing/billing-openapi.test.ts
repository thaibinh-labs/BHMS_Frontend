import { describeOpenApiContract } from '@/testing/openapi-contract';

const property = '/api/v1/properties/{propertyId}';

/**
 * The Meter, period, reading, service and charge routes have no screens yet. Listing them keeps the drift
 * check honest until the billing module brings its own adapters and schemas.
 */
describeOpenApiContract('billing', {
  operations: [
    ['post', `${property}/meters`, '201'],
    ['post', `${property}/meters/search`, '200'],
    ['get', `${property}/meters/{meterId}`, '200'],
    ['put', `${property}/meters/{meterId}`, '200'],
    ['put', `${property}/meters/{meterId}/status`, '200'],
    ['post', `${property}/meters/{meterId}/replace`, '201'],
    ['post', `${property}/billing-periods`, '201'],
    ['get', `${property}/billing-periods`, '200'],
    [
      'get',
      `${property}/billing-periods/{billingPeriodId}/reading-sheet`,
      '200',
    ],
    ['post', `${property}/billing-periods/{billingPeriodId}/readings`, '200'],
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
    ['post', `${property}/meter-readings/{meterReadingId}/correct`, '201'],
    ['post', `${property}/services`, '201'],
    ['get', `${property}/services`, '200'],
    ['put', `${property}/services/{serviceId}`, '200'],
    ['post', `${property}/services/{serviceId}/series`, '201'],
    ['put', `${property}/services/{serviceId}/series/{seriesId}`, '200'],
    [
      'post',
      `${property}/services/{serviceId}/series/{seriesId}/default`,
      '200',
    ],
    [
      'post',
      `${property}/services/{serviceId}/series/{seriesId}/versions`,
      '201',
    ],
    ['put', `${property}/services/{serviceId}/versions/{versionId}`, '200'],
    [
      'post',
      `${property}/services/{serviceId}/versions/{versionId}/publish`,
      '200',
    ],
    [
      'post',
      `${property}/services/{serviceId}/versions/{versionId}/cancel`,
      '200',
    ],
  ],
});
