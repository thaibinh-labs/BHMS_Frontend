import * as React from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';

import { PageShell } from '@/components/layouts';
import { ApiErrorState, EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { normalizeFeedbackError } from '@/components/ui/notifications';
import {
  auditHref,
  parseAuditLocation,
  type AuditLocation,
} from '@/config/audit-navigation';
import type { ApiError } from '@/lib/api-error';
import { auditIdSchema } from '@/lib/audit-search';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { useAuditHistory } from '../hooks/use-audit-history';
import { auditEntryFilters } from '../lib/audit-filters';

type ListPosition = {
  fingerprint: string;
  top: number;
  left: number;
  href?: string;
  action?: string;
};
type AuditInvestigation = {
  location: AuditLocation;
  history: ReturnType<typeof useAuditHistory>;
  names: Record<string, string>;
  rememberActor: (actor: { id: string; displayName: string }) => void;
  deny: (error: ApiError) => void;
  commit: (next: AuditLocation) => void;
  reset: () => AuditLocation;
  resetBaseline: AuditLocation;
  listPosition: React.MutableRefObject<ListPosition | null>;
};

const InvestigationContext = React.createContext<AuditInvestigation | null>(
  null,
);

export const useAuditInvestigation = () => {
  const investigation = React.useContext(InvestigationContext);

  if (!investigation) throw new Error('Audit investigation is missing.');

  return investigation;
};

const Investigation = ({
  location,
  children,
}: {
  location: AuditLocation;
  children: React.ReactNode;
}) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const context = usePropertyContext();

  const [localDenied, deny] = React.useState<ApiError | null>(null);
  const [recovering, setRecovering] = React.useState(false);

  const history = useAuditHistory(
    location,
    !location.eventId && !localDenied && !recovering,
  );

  const entry = React.useRef(auditEntryFilters(location));
  const listPosition = React.useRef<ListPosition | null>(null);
  const [names, setNames] = React.useState<Record<string, string>>({});
  const mounted = React.useRef(false);
  const recoveryPending = React.useRef(false);

  React.useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const denied = localDenied ?? history.denied;

  const recover = async () => {
    if (recoveryPending.current) return;
    recoveryPending.current = true;
    // Refetch can clear query errors before authority recovery is complete.
    deny(denied);
    setRecovering(true);

    try {
      await context.revalidateAuthority({ errorScope: 'caller' });
      if (!mounted.current) return;
      const metadata = await history.metadata.refetch();
      if (!mounted.current) return;
      if (metadata.isError) throw metadata.error;
      setNames({});
      listPosition.current = null;
      history.restart();
      deny(null);
    } catch (error) {
      if (mounted.current) deny(normalizeFeedbackError(error, t));
    } finally {
      recoveryPending.current = false;
      if (mounted.current) setRecovering(false);
    }
  };

  const commit = (next: AuditLocation) => {
    listPosition.current = null;
    void navigate(auditHref({ ...next, returnTo: location.returnTo }));
  };

  if (denied)
    return (
      <PageShell
        title={t('common:auditLog')}
        breadcrumbs={[{ label: t('common:auditLog') }]}
      >
        <ApiErrorState error={denied} />
        <Button
          action="reload"
          type="button"
          variant="secondary"
          disabled={recovering}
          onClick={() => void recover()}
        >
          {t('audit:recheckAccess')}
        </Button>
      </PageShell>
    );

  return (
    <InvestigationContext.Provider
      value={{
        location,
        history,
        names,
        deny,
        commit,
        listPosition,
        rememberActor: (actor) =>
          setNames((old) => ({
            ...old,
            [actor.id]: actor.displayName || actor.id,
          })),
        resetBaseline: entry.current,
        reset: () => {
          commit(entry.current);

          return entry.current;
        },
      }}
    >
      {children}
    </InvestigationContext.Provider>
  );
};

/** Lives above both terminal pages; evidence and cursors never enter browser storage. */
export const AuditInvestigationProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const t = useTranslate();
  const router = useLocation();
  const { eventId: pathEventId } = useParams();
  const navigate = useNavigate();
  const context = usePropertyContext();
  const { actor } = useSession();

  const propertyId = context.property?.id ?? null;
  let location: AuditLocation | null = null;

  try {
    location = parseAuditLocation(router.search);

    if (pathEventId !== undefined) {
      const eventId = auditIdSchema.parse(pathEventId);
      if (location.eventId && location.eventId !== eventId)
        throw new Error('Conflicting event.');
      location.eventId = eventId;
    }
  } catch {
    location = null; /* Invalid locations expose only explicit recovery. */
  }

  if (!location || location.propertyId !== propertyId)
    return (
      <PageShell
        title={t('common:auditLog')}
        breadcrumbs={[{ label: t('common:auditLog') }]}
      >
        <EmptyState
          title={t('audit:invalidAuditFilters')}
          description={t(
            'audit:checkTheAddressOrClearFiltersToSearchWithinThe',
          )}
          action={
            <Button
              action="clearFilters"
              type="button"
              onClick={() =>
                void navigate(`/app/audit${context.contextSearch}`, {
                  replace: true,
                })
              }
            >
              {t('audit:clearInvalidFilters')}
            </Button>
          }
        />
      </PageShell>
    );

  if (
    (pathEventId === undefined && location.eventId) ||
    (pathEventId !== undefined &&
      new URLSearchParams(router.search).has('eventId'))
  ) {
    return <Navigate to={auditHref(location)} replace />;
  }

  return (
    <Investigation
      key={`${actor?.id}:${actor?.accessVersion}:${propertyId}`}
      location={location}
    >
      {children}
    </Investigation>
  );
};
