import {
  canonicalStructureSearch,
  floorFilterKeys,
  parseStructureSearch,
  type StructureBranch,
} from '@/lib/property-workspace-search';

const branchKeys = {
  floorId: 'structureFloorId',
  q: 'structureFloorQ',
  status: 'structureFloorStatus',
  page: 'structureFloorPage',
  pageSize: 'structureFloorPageSize',
  roomPage: 'structureRoomPage',
  roomPageSize: 'structureRoomPageSize',
} as const;

/** Existing single-branch links remain authoritative for their selected Building. */
export const structureBranches = (
  source: URLSearchParams,
): StructureBranch[] => {
  const input = parseStructureSearch(source).input;
  const branches = [...(input.structureBranches ?? [])];

  if (input.structureBuildingId) {
    const branch: StructureBranch = {
      buildingId: input.structureBuildingId,
      open: true,
    };

    for (const [key, urlKey] of Object.entries(branchKeys)) {
      const value = input[urlKey];
      if (value !== undefined) Object.assign(branch, { [key]: value });
    }

    const index = branches.findIndex(
      (item) => item.buildingId === branch.buildingId,
    );
    if (index < 0) branches.push(branch);
    else branches[index] = branch;
  }

  return branches;
};

export const structureBranchParams = (
  source: URLSearchParams,
  buildingId: string,
) => {
  const next = new URLSearchParams(source);
  Object.values(branchKeys).forEach((key) => next.delete(key));
  next.delete('structureBranches');
  next.set('structureBuildingId', buildingId);
  const branch = structureBranches(source).find(
    (item) => item.buildingId === buildingId,
  );

  for (const [key, urlKey] of Object.entries(branchKeys)) {
    const value = branch?.[key as keyof typeof branchKeys];
    if (value !== undefined) next.set(urlKey, String(value));
  }

  return next;
};

export const updateStructureBranch = (
  source: URLSearchParams,
  buildingId: string,
  update: (branch: StructureBranch) => StructureBranch,
  focus = true,
) => {
  const next = canonicalStructureSearch(source).params;
  const branches = structureBranches(next);
  const previous = branches.find((item) => item.buildingId === buildingId) ?? {
    buildingId,
    open: false,
  };
  const branch = update(previous);
  const merged = [
    ...branches.filter((item) => item.buildingId !== buildingId),
    branch,
  ];
  const active = focus
    ? branch.open
      ? buildingId
      : ''
    : next.get('structureBuildingId') ?? '';
  next.set('structureBranches', JSON.stringify(merged));
  next.delete('structureBuildingId');
  Object.values(branchKeys).forEach((key) => next.delete(key));
  const selected = merged.find(
    (item) => item.buildingId === active && item.open,
  );

  if (selected) {
    next.set('structureBuildingId', selected.buildingId);

    for (const [key, urlKey] of Object.entries(branchKeys)) {
      const value = selected[key as keyof typeof branchKeys];
      if (value !== undefined) next.set(urlKey, String(value));
    }
  }

  next.delete('roomPreviewId');

  return next;
};

export const writeStructureBranchParams = (
  source: URLSearchParams,
  buildingId: string,
  params: URLSearchParams,
) =>
  updateStructureBranch(source, buildingId, (previous) => {
    const input = parseStructureSearch(params).input;
    const branch: StructureBranch = { buildingId, open: previous.open };

    for (const [key, urlKey] of Object.entries(branchKeys)) {
      const value = input[urlKey];
      if (value !== undefined) Object.assign(branch, { [key]: value });
    }

    return branch;
  });

export const selectStructureBuilding = (
  source: URLSearchParams,
  id: string,
) => {
  const next = canonicalStructureSearch(source).params;
  if (id) next.set('structureBuildingId', id);
  else next.delete('structureBuildingId');
  next.delete('structureFloorId');
  Object.values(floorFilterKeys).forEach((key) => next.delete(key));
  next.delete('structureRoomPage');
  next.delete('roomPreviewId');

  return next;
};

export const selectStructureFloor = (source: URLSearchParams, id: string) => {
  const next = canonicalStructureSearch(source).params;
  if (id) next.set('structureFloorId', id);
  else next.delete('structureFloorId');
  next.delete('structureRoomPage');

  return next;
};
