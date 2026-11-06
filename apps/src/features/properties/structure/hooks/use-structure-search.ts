import * as React from 'react';
import {
  createSearchParams,
  useSearchParams,
  type SetURLSearchParams,
} from 'react-router';

import {
  selectStructureFloor,
  structureBranches,
  structureBranchParams,
  updateStructureBranch,
  writeStructureBranchParams,
} from '@/features/properties/navigation/structure-search';
import { useHierarchyFilters } from '@/features/properties/shared/hooks/use-hierarchy-filters';
import {
  parseStructureSearch,
  structureAliases,
  structureBuildingFilterKeys,
  structureFilterKeys,
} from '@/lib/property-workspace-search';

export const useStructureSearch = () => {
  const [params, setParams] = useSearchParams();

  const current = React.useRef(params);

  current.current = params;

  // Several open branches can finish loading in the same commit. Merge their
  // URL writes before navigating rather than overwriting a sibling's selection.
  const mutate = (
    update: (source: URLSearchParams) => URLSearchParams,
    replace = false,
  ) => {
    current.current = update(current.current);
    setParams(current.current, { replace });
  };

  const parsed = parseStructureSearch(params);
  const canonical = params.toString() === parsed.params.toString();
  const canonicalSearch = parsed.params.toString();

  React.useEffect(() => {
    if (parsed.valid && !canonical)
      setParams(new URLSearchParams(canonicalSearch), { replace: true });
  }, [canonical, parsed.valid, canonicalSearch, setParams]);

  const selected = parsed.input.structureBuildingId ?? '';

  const buildings = useHierarchyFilters(structureBuildingFilterKeys);

  return {
    valid: parsed.valid && canonical,
    malformed: !parsed.valid,
    input: parsed.input,
    buildings,
    branches: structureBranches(parsed.params),
    branchInput: (id: string) =>
      parseStructureSearch(structureBranchParams(parsed.params, id)).input,
    branchFilters: (id: string) => ({
      params: structureBranchParams(parsed.params, id),
      setParams: ((update, options) =>
        mutate((source) => {
          const projection = structureBranchParams(source, id);
          const next = createSearchParams(
            typeof update === 'function' ? update(projection) : update,
          );

          return writeStructureBranchParams(source, id, next);
        }, options?.replace)) as SetURLSearchParams,
    }),
    selectBuilding: (id: string) =>
      mutate((source) =>
        updateStructureBranch(source, id, (branch) => ({
          ...branch,
          open: !branch.open,
        })),
      ),
    selectFloor: (id: string, buildingId = selected, automatic = false) =>
      mutate((source) => {
        const next = selectStructureFloor(
          structureBranchParams(source, buildingId),
          id,
        );
        const result = writeStructureBranchParams(source, buildingId, next);
        // An automatic selection must not steal the active URL branch.
        if (automatic)
          return updateStructureBranch(
            source,
            buildingId,
            () =>
              structureBranches(result).find(
                (branch) => branch.buildingId === buildingId,
              )!,
            false,
          );

        return result;
      }, automatic),
    page: (
      key: 'structureIndependentPage' | 'structureRoomPage',
      value: number,
    ) =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.set(key, String(value));

        return next;
      }),
    recover: () =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        [...structureFilterKeys, ...Object.keys(structureAliases)].forEach(
          (key) => next.delete(key),
        );

        return next;
      }),
  };
};
