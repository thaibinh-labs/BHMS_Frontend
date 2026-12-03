import * as React from 'react';

import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Floor } from '@/features/properties/api/hierarchy-contracts';
import { RoomChoice } from '@/features/properties/shared/components/room-controls';
import type { HierarchyFilterModel } from '@/features/properties/shared/lib/control-models';
import { StructureLoadMore } from '@/features/properties/structure/components/structure-load-more';
import type { useStructureFloors } from '@/features/properties/structure/hooks/use-structure-pages';
import { useTranslate } from '@/lib/i18n/instance';

export const StructureFloorSelector = ({
  query,
  selected,
  selectedId,
  filters,
  select,
  createAction,
  panel,
  children,
}: {
  query: ReturnType<typeof useStructureFloors>;
  selected?: Floor;
  selectedId: string;
  filters: HierarchyFilterModel;
  select: (id: string) => void;
  createAction?: React.ReactNode;
  panel?: React.ReactNode;
  children?: React.ReactNode;
}) => {
  const t = useTranslate();

  const [preferSelector, setPreferSelector] = React.useState(false);
  const established = React.useRef(false);

  if (query.data) established.current = true;

  const root = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);

  React.useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;

    const measure = () => setWidth(node.clientWidth);

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  const filtered = Boolean(filters.input.search || filters.input.status);
  const empty =
    query.ready && !query.error && query.totalCount === 0 && !filtered;
  const miss = query.ready && !query.error && !query.items.length && filtered;
  const small =
    !preferSelector &&
    width > 0 &&
    query.totalCount !== undefined &&
    query.totalCount > 0 &&
    query.totalCount <= 6 &&
    !query.hasPreviousPage &&
    !query.hasNextPage &&
    !filtered &&
    (!selectedId || query.items.some((floor) => floor.id === selectedId));
  const options = [
    ...(selected ? [selected] : []),
    ...query.items.filter((floor) => floor.id !== selected?.id),
  ].map((floor) => ({
    value: floor.id,
    label: `${floor.code} · ${floor.name}${floor.status === 'inactive' ? t('common:inactive2') : ''}`,
  }));
  const tabFloors =
    selected && !query.items.some((floor) => floor.id === selected.id)
      ? [selected, ...query.items]
      : query.items;
  const floorTabs = (
    <TabsList
      aria-label={t('properties:selectFloor')}
      className="min-w-0 flex-1 basis-52 justify-start gap-1 overflow-x-auto"
    >
      {tabFloors.map((floor) => (
        <TabsTrigger
          key={floor.id}
          value={floor.id}
          className="min-h-11 shrink-0 px-3 font-medium hover:bg-secondary hover:text-foreground data-[state=active]:font-semibold"
          onFocus={(event) =>
            event.currentTarget.scrollIntoView({
              block: 'nearest',
              inline: 'nearest',
            })
          }
        >
          {floor.code} · {floor.name}
          {floor.status === 'inactive' ? t('common:inactive2') : ''}
        </TabsTrigger>
      ))}
    </TabsList>
  );
  const actions = (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {createAction}
      {children}
    </div>
  );

  return (
    <div ref={root} data-structure-collection className="min-w-0 space-y-3">
      <QueryState
        pending={query.isPending}
        error={!query.data || query.blocked ? query.error : null}
        retry={() => void query.refetch()}
      />
      {empty ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">
            {t('properties:noFloorsYet2')}
          </p>
          {createAction}
        </div>
      ) : (
        !query.blocked && (
          <>
            {small ? (
              <Tabs
                value={selectedId}
                onValueChange={select}
                activationMode="manual"
                className="min-w-0"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  {floorTabs}
                  {actions}
                </div>
                {selectedId && (
                  <TabsContent value={selectedId} className="mt-3">
                    {panel}
                  </TabsContent>
                )}
              </Tabs>
            ) : (
              <Tabs
                value={selectedId}
                onValueChange={select}
                activationMode="manual"
                className="min-w-0"
              >
                {width > 0 && <div className="flex min-w-0">{floorTabs}</div>}
                {query.data || established.current ? (
                  <div className="flex min-w-0 flex-wrap items-end gap-3">
                    <div className="min-w-0 flex-1 basis-60">
                      <SearchableSelect
                        mode="single"
                        label={t('properties:selectFloor')}
                        options={options}
                        value={selected?.id ?? null}
                        placeholder={t('properties:selectAFloorToViewRooms')}
                        onValueChange={(id) => select(id ?? '')}
                        loading={query.isPending}
                        onRetry={() => void query.refetch()}
                        remote={{
                          search: filters.searchDraft,
                          onSearchChange: filters.changeSearch,
                          onCompositionStart: filters.compositionStart,
                          onCompositionEnd: filters.compositionEnd,
                          onOpenChange: (open) => {
                            if (open) setPreferSelector(true);
                          },
                          hasMore: query.hasNextPage,
                          loadingMore: query.isFetching,
                          loadMoreError: query.isFetchNextPageError
                            ? t('properties:couldNotLoadMoreFloors')
                            : undefined,
                          onLoadMore: () => {
                            if (!query.isFetching)
                              void query.fetchNextPage({
                                cancelRefetch: false,
                              });
                          },
                        }}
                      />
                    </div>
                    {actions}
                  </div>
                ) : (
                  actions
                )}
                {(query.data || established.current) && (
                  <details className="text-sm">
                    <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {t('properties:floorFilters')}
                      {filters.input.search ? ` · ${filters.input.search}` : ''}
                      {filters.input.status
                        ? ` · ${filters.input.status === 'active' ? t('common:active') : t('common:inactive')}`
                        : ''}
                    </summary>
                    <div className="flex flex-wrap items-end gap-2 py-2">
                      <RoomChoice
                        label={t('properties:floorStatus')}
                        value={filters.input.status ?? 'all'}
                        onChange={(value) =>
                          filters.update('status', value === 'all' ? '' : value)
                        }
                        options={[
                          { value: 'all', label: t('common:allStatuses') },
                          { value: 'active', label: t('common:active') },
                          { value: 'inactive', label: t('common:inactive') },
                        ]}
                      />
                      {filtered && !miss && (
                        <Button
                          action="clearFilters"
                          variant="tertiary"
                          onClick={filters.reset}
                        />
                      )}
                    </div>
                  </details>
                )}
                {miss && (
                  <div className="flex flex-wrap items-center gap-3">
                    <p role="status" className="text-sm text-muted-foreground">
                      {t('properties:noMatchingFloors2')}
                    </p>
                    <Button
                      action="clearFilters"
                      variant="tertiary"
                      onClick={filters.reset}
                    />
                  </div>
                )}
                {query.hasPreviousPage && (
                  <StructureLoadMore
                    query={{ ...query, hasNextPage: false }}
                    label={t('properties:floor')}
                  />
                )}
                {query.error &&
                  query.data &&
                  !query.isFetchNextPageError &&
                  !query.isFetchPreviousPageError && (
                    <QueryState
                      pending={false}
                      error={query.error}
                      retry={() => void query.refetch()}
                      notificationOnly
                    />
                  )}
                {selectedId && (
                  <TabsContent value={selectedId} className="mt-3">
                    {panel}
                  </TabsContent>
                )}
              </Tabs>
            )}
          </>
        )
      )}
    </div>
  );
};
