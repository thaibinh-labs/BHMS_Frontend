import { FilterBar, FilterSelect } from '@/components/data-display';
import { useTranslate } from '@/lib/i18n/instance';

import {
  debtBucketValues,
  paymentMethodValues,
  revenueKindValues,
} from '../api/financial-contracts';
import type { FinancialCriteria } from '../hooks/use-financial-report';
import type { FinancialReportId } from '../lib/report-filters';

import { bucketLabel, kindLabel, methodLabel } from './financial-columns';

type Patch = Partial<
  Record<'kind' | 'method' | 'bucket' | 'overdueOnly' | 'roomId', string>
>;

/** The one debt filter: any open debt, any overdue debt, or one overdue group. */
const debtStatus = (criteria: FinancialCriteria) =>
  criteria.bucket || (criteria.overdueOnly ? 'overdue' : '');

/** The fields of a money list; each applies as it changes, so there is no search button. */
export const FinancialFilters = ({
  report,
  criteria,
  filtered,
  onChange,
  onClear,
}: {
  report: Exclude<FinancialReportId, 'deposits'>;
  criteria: FinancialCriteria;
  filtered: boolean;
  onChange: (patch: Patch) => void;
  onClear: () => void;
}) => {
  const t = useTranslate();

  return (
    <FilterBar
      label={t('reports:searchReport')}
      filtered={filtered}
      submittable={false}
      onSubmit={() => undefined}
      onClear={onClear}
    >
      {report === 'revenue'
        ? [
            <FilterSelect
              key="kind"
              label={t('reports:kind')}
              value={criteria.kind}
              anyLabel={t('reports:allKinds')}
              options={revenueKindValues.map((value) => ({
                value,
                label: t(kindLabel[value]),
              }))}
              onChange={(kind) => onChange({ kind })}
            />,
            <FilterSelect
              key="method"
              label={t('reports:methodColumn')}
              value={criteria.method}
              anyLabel={t('reports:allMethods')}
              options={paymentMethodValues.map((value) => ({
                value,
                label: t(methodLabel[value]),
              }))}
              onChange={(method) => onChange({ method })}
            />,
          ]
        : [
            <FilterSelect
              key="status"
              label={t('reports:debtStatus')}
              value={debtStatus(criteria)}
              anyLabel={t('reports:allOpenDebt')}
              options={[
                { value: 'overdue', label: t('reports:overdueOnly') },
                ...debtBucketValues.map((value) => ({
                  value,
                  label: t(bucketLabel[value]),
                })),
              ]}
              onChange={(status) =>
                onChange({
                  bucket: status === 'overdue' ? '' : status,
                  overdueOnly: status === 'overdue' ? 'true' : '',
                })
              }
            />,
          ]}
    </FilterBar>
  );
};
