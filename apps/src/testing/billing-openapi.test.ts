import { describeOpenApiContract } from '@/testing/openapi-contract';

const property = '/api/v1/properties/{propertyId}';

/**
 * The Meter, period and reading routes have no screens yet. Listing them keeps the drift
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
    ['post', `${property}/meter-readings/search`, '200'],
    ['post', `${property}/meter-readings/{meterReadingId}/correct`, '201'],
  ],
});
