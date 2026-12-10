import { useNavigate } from 'react-router';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export type ModuleView<V extends string> = {
  value: V;
  label: string;
  href: string;
};

/** The views of a module as tabs. Each view keeps its own filters in its own URL. */
export const ModuleViewTabs = <V extends string>({
  label,
  view,
  views,
  replace = false,
}: {
  label: string;
  view: V;
  views: readonly ModuleView<V>[];
  /** Switching replaces the history entry instead of adding one. */
  replace?: boolean;
}) => {
  const navigate = useNavigate();

  return (
    <Tabs
      value={view}
      onValueChange={(next) => {
        const target = views.find((item) => item.value === next);
        if (target) navigate(target.href, { replace });
      }}
    >
      <TabsList aria-label={label}>
        {views.map((item) => (
          <TabsTrigger key={item.value} value={item.value}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
};
