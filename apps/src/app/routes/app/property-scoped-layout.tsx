import { Outlet, useOutletContext, useParams } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { uuidSchema } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';
import type { MessageKey } from '@/lib/i18n/resources';
import { usePropertyContext } from '@/lib/property-context';

type PropertyScope = { propertyId: string };

/** The selected Property of a module whose pages exist only under one Property. */
export const usePropertyScope = () => useOutletContext<PropertyScope>();

/**
 * Pages of a Property-scoped module render only with one Property selected and a valid
 * record id. CatalogGuard has already checked the session, the context and the capability.
 */
export const PropertyScopedLayout = ({
  copy,
  idParam,
  listHref,
}: {
  copy: {
    title: MessageKey;
    chooseTitle: MessageKey;
    chooseDescription: MessageKey;
    notFoundTitle: MessageKey;
    notFoundDescription: MessageKey;
  };
  /** The route parameters that name a record of the module. */
  idParam: string | readonly string[];
  listHref: (propertyId: string) => string;
}) => {
  const t = useTranslate();
  const { selection } = usePropertyContext();
  const params = useParams();
  const id = [idParam]
    .flat()
    .map((name) => params[name])
    .find(Boolean);

  // The all-Properties scope has no pages in these modules.
  if (selection.kind !== 'property')
    return (
      <PageShell
        title={t(copy.title)}
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: t(copy.title) },
        ]}
      >
        <EmptyState
          title={t(copy.chooseTitle)}
          description={t(copy.chooseDescription)}
        />
      </PageShell>
    );

  const { propertyId } = selection;

  if (id && !uuidSchema.safeParse(id).success)
    return (
      <PageShell
        title={t(copy.notFoundTitle)}
        breadcrumbs={[
          { label: 'BHMS', href: '/app' },
          { label: t(copy.title), href: listHref(propertyId) },
          { label: t('common:dataNotFound') },
        ]}
        actions={[backToListAction(listHref(propertyId), t)]}
      >
        <EmptyState
          title={t('common:dataNotFound')}
          description={t(copy.notFoundDescription)}
        />
      </PageShell>
    );

  return <Outlet context={{ propertyId } satisfies PropertyScope} />;
};
