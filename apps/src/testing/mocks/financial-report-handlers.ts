import { http } from 'msw';

import {
  debtBreakdownRequestSchema,
  debtSearchRequestSchema,
  depositSearchRequestSchema,
  financialSummaryRequestSchema,
  revenueSearchRequestSchema,
  revenueSeriesRequestSchema,
  type DebtRow,
  type DepositRow,
  type RevenueRow,
} from '@/features/reports/api/financial-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { businessToday } from '@/lib/business-date';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockProperties,
  mockPropertyAccess,
} from './access-fixtures';
import { execute, fail, validate } from './mock-results';
import { reportDataset } from './report-handlers';

const id = (kind: number, index: number) =>
  `${kind}0000000-0000-4000-8000-${String(index).padStart(12, '0')}`;

const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
};

type Dataset = {
  revenue: (RevenueRow & { changedAt: string })[];
  debt: (DebtRow & { changedAt: string })[];
  deposits: (DepositRow & { changedAt: string })[];
};

const monthOf = (day: string) => day.slice(0, 7);

const monthStart = (month: string, offset: number) => {
  const [year, number] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, number - 1 + offset, 1));

  return date.toISOString().slice(0, 10);
};

/**
 * Money records over the last seven months for each Property: collected Payments, one refund a
 * month, Invoices issued, a few unallocated Payments, issued Invoices still owed (one in each
 * overdue bucket and one not yet due) and the Deposits held. The summaries are computed from
 * these rows on each request, so a drilldown always adds up to its figure.
 */
export const buildFinancialDataset = (today = businessToday()): Dataset => {
  const revenue: Dataset['revenue'] = [];
  const debt: Dataset['debt'] = [];
  const deposits: Dataset['deposits'] = [];
  const changedAt = new Date().toISOString();
  const contracts = reportDataset.contracts;
  let sequence = 0;
  const next = () => (sequence += 1);

  mockProperties.forEach((property, propertyPosition) => {
    const own = contracts.filter(
      (contract) => contract.propertyId === property.id,
    );
    const pick = (index: number) => own[index % own.length];

    for (let back = 0; back < 7; back += 1) {
      const start = monthStart(monthOf(today), -back);

      const day = (offset: number) => {
        const value = addDays(start, offset);

        return value > today ? today : value;
      };

      const scale = 1 + propertyPosition * 0.4 + (6 - back) * 0.05;
      const records: [
        RevenueRow['kind'],
        number,
        number,
        'cash' | 'bank_transfer' | null,
      ][] = [
        ['collected', 4, 3_000_000, 'cash'],
        ['collected', 11, 3_500_000, 'bank_transfer'],
        ['collected', 18, 2_800_000, 'bank_transfer'],
        ['refunded', 13, 500_000, 'cash'],
        ['invoiced', 1, 3_000_000, null],
        ['invoiced', 1, 3_500_000, null],
        ['invoiced', 1, 3_300_000, null],
        ['invoiced', 1, 2_800_000, null],
      ];
      records.forEach(([kind, offset, amount, method], position) => {
        const contract = pick(position);
        const number = next();
        revenue.push({
          kind,
          id: id(6, number),
          paymentId:
            kind === 'invoiced'
              ? null
              : kind === 'refunded'
                ? id(5, number)
                : id(6, number),
          propertyId: property.id,
          propertyCode: property.code,
          propertyName: property.name,
          date: day(offset),
          code:
            kind === 'invoiced'
              ? `INV-${property.code}-${number}`
              : kind === 'refunded'
                ? `RF-${property.code}-${number}`
                : `PAY-${property.code}-${number}`,
          method,
          reference: method === 'bank_transfer' ? `CK${number}` : null,
          counterparty: contract.holderName,
          roomCode: contract.roomCode,
          amount: String(Math.round(amount * scale)),
          changedAt,
        });
      });
    }

    [450_000, 1_200_000].forEach((amount, position) => {
      const number = next();
      revenue.push({
        kind: 'unallocated',
        id: id(6, number),
        paymentId: id(6, number),
        propertyId: property.id,
        propertyCode: property.code,
        propertyName: property.name,
        date: addDays(today, -2 - position),
        code: `PAY-${property.code}-${number}`,
        method: 'bank_transfer',
        reference: `CK${number}`,
        counterparty: pick(position + 3).holderName,
        roomCode: pick(position + 3).roomCode,
        amount: String(amount),
        changedAt,
      });
    });

    // Due days from today: three overdue buckets and one invoice not yet due.
    [-3, -12, -24, -50, 6].forEach((due, position) => {
      const contract = pick(position);
      const number = next();
      const total = 3_000_000 + position * 250_000;
      const paid = position % 2 ? 1_000_000 : 0;
      debt.push({
        invoiceId: id(7, number),
        code: `INV-${property.code}-D${number}`,
        propertyId: property.id,
        propertyCode: property.code,
        propertyName: property.name,
        contractId: contract.id,
        contractCode: contract.code,
        roomId: contract.roomId,
        roomCode: contract.roomCode,
        recipientName: contract.holderName,
        month: monthOf(addDays(today, due - 10)),
        dueDate: addDays(today, due),
        total: String(total),
        paid: String(paid),
        outstanding: String(total - paid),
        settlementStatus: paid ? 'partially_paid' : 'unpaid',
        overdue: due < 0,
        overdueDays: due < 0 ? -due : 0,
        changedAt,
      });
    });

    own.slice(0, 4).forEach((contract, position) => {
      deposits.push({
        id: id(8, deposits.length + 1),
        propertyId: property.id,
        propertyCode: property.code,
        propertyName: property.name,
        contractId: contract.id,
        contractCode: contract.code,
        contractStatus: 'active',
        roomId: contract.roomId,
        roomCode: contract.roomCode,
        collectedOn: addDays(today, -100 - position * 7),
        method: position % 2 ? 'cash' : 'bank_transfer',
        amount: String(3_000_000 + position * 500_000),
        status: 'held',
        changedAt,
      });
    });
  });

  return { revenue, debt, deposits };
};

export let financialDataset = buildFinancialDataset();

export const resetFinancialFixtures = () => {
  financialDataset = buildFinancialDataset();
};

const sum = (values: Iterable<string>) => {
  let total = 0n;
  for (const value of values) total += BigInt(value);

  return total;
};

const text = (value: bigint) => value.toString();

type Zone = { from: string; to: string };

const revenueOf = (propertyIds: readonly string[], zone: Zone) => {
  const rows = financialDataset.revenue.filter(
    (row) =>
      propertyIds.includes(row.propertyId) &&
      row.date >= zone.from &&
      row.date <= zone.to,
  );
  const of = (kind: RevenueRow['kind'], method?: string) =>
    sum(
      rows
        .filter(
          (row) => row.kind === kind && (!method || row.method === method),
        )
        .map((row) => row.amount),
    );

  const figures = (method?: string) => {
    const gross = of('collected', method);
    const refunded = of('refunded', method);

    return { gross, refunded, net: gross - refunded };
  };

  return { figures, invoiced: () => of('invoiced') };
};

const asText = (value: { gross: bigint; refunded: bigint; net: bigint }) => ({
  gross: text(value.gross),
  refunded: text(value.refunded),
  net: text(value.net),
});

const debtFigures = (propertyIds: readonly string[]) => {
  const rows = financialDataset.debt.filter((row) =>
    propertyIds.includes(row.propertyId),
  );
  const outstanding = sum(rows.map((row) => row.outstanding));
  const overdue = sum(
    rows.filter((row) => row.overdue).map((row) => row.outstanding),
  );

  return {
    invoiceCount: rows.length,
    outstanding: text(outstanding),
    overdue: text(overdue),
    notYetDue: text(outstanding - overdue),
  };
};

const figuresOf = (propertyIds: readonly string[], zone: Zone) => {
  const revenue = revenueOf(propertyIds, zone);
  const held = financialDataset.deposits.filter((row) =>
    propertyIds.includes(row.propertyId),
  );
  const unallocated = financialDataset.revenue.filter(
    (row) => row.kind === 'unallocated' && propertyIds.includes(row.propertyId),
  );

  return {
    revenue: asText(revenue.figures()),
    invoiced: text(revenue.invoiced()),
    debt: debtFigures(propertyIds),
    deposits: {
      heldCount: held.length,
      heldTotal: text(sum(held.map((row) => row.amount))),
    },
    unallocated: {
      paymentCount: unallocated.length,
      amount: text(sum(unallocated.map((row) => row.amount))),
    },
  };
};

const change = (current: bigint, previous: bigint) => ({
  previous: text(previous),
  delta: text(current - previous),
  percent:
    previous === 0n
      ? null
      : (Number(((current - previous) * 10000n) / previous) / 100).toFixed(2),
});

const days = (zone: Zone) =>
  (Date.parse(zone.to) - Date.parse(zone.from)) / 86_400_000 + 1;

/** A stored record carries its change time for the out-of-date check; the API never returns it. */
const strip = <T extends { changedAt: string }>({
  changedAt,
  ...row
}: T): Omit<T, 'changedAt'> => (void changedAt, row);

const paged = <T>(items: T[], page = 1, pageSize = 20) => ({
  items: items.slice((page - 1) * pageSize, page * pageSize),
  totalCount: items.length,
  page,
  pageSize,
});

export const createFinancialReportHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  const scopeOf = (
    request: Request,
    selected: readonly string[] | undefined,
  ) => {
    const role = authenticate(request);
    if (!role) return fail(401, 'authentication_required');
    const actor = fixtureActor(role);
    const can = (propertyId: string, capability: string) =>
      mockPropertyAccess(actor.id, propertyId)?.effectiveCapabilities.includes(
        capability as never,
      ) ?? false;
    const reachable = mockProperties
      .map((property) => property.id)
      .filter((propertyId) => can(propertyId, 'report.financial.read'));
    if (reachable.length === 0) return fail(403, 'forbidden');

    return {
      propertyIds: selected?.length
        ? reachable.filter((propertyId) => selected.includes(propertyId))
        : reachable,
      canReadTenants: (propertyId: string) => can(propertyId, 'tenant.read'),
      canReadInvoices: (propertyId: string) => can(propertyId, 'invoice.read'),
    };
  };

  const post = (
    route: string,
    answer: (body: unknown, request: Request) => unknown,
  ) =>
    http.post(`*${route}`, async ({ request }) => {
      const body: unknown = await request.json();

      return execute(() => answer(body, request));
    });

  const stamp = (propertyIds: string[]) => ({
    generatedAt: new Date().toISOString(),
    propertyIds,
  });

  /** True when a record in the page's scope changed after the summary being explained. */
  const outOfDate = (
    generatedAt: string | undefined,
    rows: { changedAt: string }[],
  ) => Boolean(generatedAt) && rows.some((row) => row.changedAt > generatedAt!);

  return [
    post(apiRoutes.reports.financialSummary, (body, request) => {
      const input = validate(financialSummaryRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const period = { from: input.from, to: input.to };
      if (days(period) > 366)
        fail(400, 'validation_failed', {
          To: ['The period is longer than 366 days.'],
        });
      const previous = input.compare
        ? {
            from: addDays(input.from, -days(period)),
            to: addDays(input.from, -1),
          }
        : null;
      const ids = scope.propertyIds;
      const now = revenueOf(ids, period);
      const before = previous ? revenueOf(ids, previous) : null;
      const propertyList = mockProperties
        .filter((property) => ids.includes(property.id))
        .sort((a, b) => a.code.localeCompare(b.code));
      const methods = (['cash', 'bank_transfer'] as const).map((method) => ({
        method,
        revenue: asText(now.figures(method)),
      }));

      return {
        ...stamp(ids),
        period,
        previousPeriod: previous,
        totals: figuresOf(ids, period),
        comparison:
          before &&
          (() => {
            const a = now.figures();
            const b = before.figures();

            return {
              gross: change(a.gross, b.gross),
              refunded: change(a.refunded, b.refunded),
              net: change(a.net, b.net),
              invoiced: change(now.invoiced(), before.invoiced()),
            };
          })(),
        properties: propertyList.map((property) => ({
          propertyId: property.id,
          code: property.code,
          name: property.name,
          figures: figuresOf([property.id], period),
        })),
        methods,
      };
    }),
    post(apiRoutes.reports.financialRevenueSeries, (body, request) => {
      const input = validate(revenueSeriesRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const last = monthOf(input.to ?? businessToday());
      const count = input.months ?? 6;

      return {
        ...stamp(scope.propertyIds),
        months: Array.from({ length: count }, (_, position) => {
          const month = monthOf(monthStart(last, position - count + 1));
          const zone = {
            from: `${month}-01`,
            to: addDays(monthStart(month, 1), -1),
          };
          const revenue = revenueOf(scope.propertyIds, zone);

          return {
            month,
            revenue: asText(revenue.figures()),
            invoiced: text(revenue.invoiced()),
          };
        }),
      };
    }),
    post(apiRoutes.reports.financialDebtBreakdown, (body, request) => {
      const input = validate(debtBreakdownRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const rows = financialDataset.debt.filter((row) =>
        scope.propertyIds.includes(row.propertyId),
      );
      const bucket = (low: number, high: number) =>
        text(
          sum(
            rows
              .filter(
                (row) => row.overdueDays >= low && row.overdueDays <= high,
              )
              .map((row) => row.outstanding),
          ),
        );
      const byRoom = new Map<string, DebtRow[]>();
      for (const row of rows)
        byRoom.set(row.roomId, [...(byRoom.get(row.roomId) ?? []), row]);

      return {
        ...stamp(scope.propertyIds),
        debt: debtFigures(scope.propertyIds),
        overdue: {
          days1To7: bucket(1, 7),
          days8To30: bucket(8, 30),
          over30Days: bucket(31, Infinity),
        },
        topRooms: [...byRoom.values()]
          .map((group) => ({
            propertyId: group[0].propertyId,
            propertyCode: group[0].propertyCode,
            roomId: group[0].roomId,
            roomCode: group[0].roomCode,
            outstanding: sum(group.map((row) => row.outstanding)),
            invoiceCount: group.length,
          }))
          .sort(
            (a, b) =>
              Number(b.outstanding - a.outstanding) ||
              a.roomCode.localeCompare(b.roomCode),
          )
          .slice(0, 5)
          .map((room) => ({ ...room, outstanding: text(room.outstanding) })),
      };
    }),
    post(apiRoutes.reports.financialRevenue, (body, request) => {
      const input = validate(revenueSearchRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const kind = input.kind;
      if (kind !== 'unallocated' && (!input.from || !input.to))
        fail(400, 'validation_failed', {
          From: ['The period is required.'],
        });
      if (kind === 'invoiced' && input.method)
        fail(400, 'validation_failed', {
          Method: ['A method cannot be combined with invoiced.'],
        });
      const rows = financialDataset.revenue
        .filter(
          (row) =>
            scope.propertyIds.includes(row.propertyId) &&
            (kind
              ? row.kind === kind
              : row.kind === 'collected' || row.kind === 'refunded') &&
            (kind === 'unallocated' ||
              (row.date >= input.from! && row.date <= input.to!)) &&
            (!input.method || row.method === input.method),
        )
        .sort(
          (a, b) =>
            a.propertyCode.localeCompare(b.propertyCode) ||
            b.date.localeCompare(a.date) ||
            a.id.localeCompare(b.id),
        );
      const page = paged(rows, input.page, input.pageSize);

      return {
        ...stamp(scope.propertyIds),
        ...page,
        items: page.items.map(strip).map((row) => ({
          ...row,
          counterparty: (
            row.kind === 'invoiced'
              ? scope.canReadInvoices(row.propertyId)
              : scope.canReadTenants(row.propertyId)
          )
            ? row.counterparty
            : null,
        })),
        outOfDate: outOfDate(input.generatedAt, rows),
      };
    }),
    post(apiRoutes.reports.financialDebt, (body, request) => {
      const input = validate(debtSearchRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const bucketRange = {
        days_1_7: [1, 7],
        days_8_30: [8, 30],
        over_30: [31, Infinity],
      } as const;
      const rows = financialDataset.debt
        .filter((row) => {
          const range = input.bucket ? bucketRange[input.bucket] : null;

          return (
            scope.propertyIds.includes(row.propertyId) &&
            (!input.contractId || row.contractId === input.contractId) &&
            (!input.roomId || row.roomId === input.roomId) &&
            (!input.roomCode || row.roomCode.includes(input.roomCode)) &&
            (!input.overdueOnly || row.overdue) &&
            (!range ||
              (row.overdue &&
                row.overdueDays >= range[0] &&
                row.overdueDays <= range[1])) &&
            (!input.dueFrom || row.dueDate >= input.dueFrom) &&
            (!input.dueTo || row.dueDate <= input.dueTo) &&
            (input.minOutstanding === undefined ||
              BigInt(row.outstanding) >= BigInt(input.minOutstanding)) &&
            (input.maxOutstanding === undefined ||
              BigInt(row.outstanding) <= BigInt(input.maxOutstanding))
          );
        })
        .sort(
          (a, b) =>
            a.propertyCode.localeCompare(b.propertyCode) ||
            a.dueDate.localeCompare(b.dueDate) ||
            a.invoiceId.localeCompare(b.invoiceId),
        );
      const page = paged(rows, input.page, input.pageSize);

      return {
        ...stamp(scope.propertyIds),
        ...page,
        items: page.items.map(strip).map((row) => ({
          ...row,
          recipientName: scope.canReadInvoices(row.propertyId)
            ? row.recipientName
            : null,
        })),
        outOfDate: outOfDate(input.generatedAt, rows),
      };
    }),
    post(apiRoutes.reports.financialDeposits, (body, request) => {
      const input = validate(depositSearchRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const rows = financialDataset.deposits
        .filter(
          (row) =>
            scope.propertyIds.includes(row.propertyId) &&
            (!input.contractId || row.contractId === input.contractId) &&
            (!input.roomId || row.roomId === input.roomId),
        )
        .sort(
          (a, b) =>
            a.propertyCode.localeCompare(b.propertyCode) ||
            b.collectedOn.localeCompare(a.collectedOn) ||
            a.id.localeCompare(b.id),
        );
      const page = paged(rows, input.page, input.pageSize);

      return {
        ...stamp(scope.propertyIds),
        ...page,
        items: page.items.map(strip),
        outOfDate: outOfDate(input.generatedAt, rows),
      };
    }),
  ];
};
