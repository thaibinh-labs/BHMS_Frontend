import { phoneDigitCount } from '@/lib/validation-rules';

import type { Contract } from '../api/contract-contracts';

export type Person = {
  tenantId: string;
  fullName: string;
  phone?: string | null;
};
export type Plan = { person: Person; plannedStartDate: string };
export type People = {
  primaryId: string;
  members: Person[];
  occupants: Plan[];
};
export type Role = 'primary' | 'co' | 'none';

/** The server's copy of the people of a Contract, in the shape the full replace takes. */
export const peopleOfContract = (contract: Contract): People => {
  const members = (contract.members ?? []).map((member) => ({
    tenantId: member.tenantId,
    fullName: member.fullName,
    phone: member.phone,
  }));
  const primary = contract.members?.find((member) => member.isPrimary);

  return {
    primaryId: primary?.tenantId ?? members[0]?.tenantId ?? '',
    members,
    occupants: (contract.occupants ?? [])
      .filter((occupant) => occupant.status !== 'cancelled')
      .map((occupant) => ({
        person: { tenantId: occupant.tenantId, fullName: occupant.fullName },
        plannedStartDate: occupant.startDate,
      })),
  };
};

/** Each person once: the primary holder first, then the other members, then those who only live there. */
export const listPeople = (people: People): Person[] => {
  const seen = new Map<string, Person>();
  for (const member of people.members) seen.set(member.tenantId, member);
  for (const plan of people.occupants)
    if (!seen.has(plan.person.tenantId))
      seen.set(plan.person.tenantId, plan.person);

  return [...seen.values()].sort(
    (a, b) =>
      Number(b.tenantId === people.primaryId) -
      Number(a.tenantId === people.primaryId),
  );
};

export const roleOf = (people: People, id: string): Role =>
  id === people.primaryId
    ? 'primary'
    : people.members.some((member) => member.tenantId === id)
      ? 'co'
      : 'none';

export const planOf = (people: People, id: string) =>
  people.occupants.find((plan) => plan.person.tenantId === id);

/** New people live in the Room from the start of the Contract and do not sign. */
export const addPeople = (
  people: People,
  added: readonly Person[],
  startDate: string,
): People => {
  const known = new Set(listPeople(people).map((person) => person.tenantId));
  const fresh = added.filter((person) => !known.has(person.tenantId));

  return {
    ...people,
    occupants: [
      ...people.occupants,
      ...fresh.map((person) => ({ person, plannedStartDate: startDate })),
    ],
  };
};

/** Sets the role of one person and whether (and from when) they live in the Room. */
export const changePerson = (
  people: People,
  person: Person,
  role: Role,
  plan: Plan | undefined,
): People => {
  const id = person.tenantId;
  const others = people.members.filter((member) => member.tenantId !== id);
  const primaryId = role === 'primary' ? id : people.primaryId;

  return {
    primaryId,
    members: role === 'none' && id !== primaryId ? others : [...others, person],
    occupants: [
      ...people.occupants.filter((entry) => entry.person.tenantId !== id),
      ...(plan ? [plan] : []),
    ],
  };
};

export const removePerson = (people: People, id: string): People => ({
  ...people,
  members: people.members.filter((member) => member.tenantId !== id),
  occupants: people.occupants.filter((plan) => plan.person.tenantId !== id),
});

export const participantsInput = (people: People, version: number) => ({
  primaryContractHolderTenantId: people.primaryId,
  coTenantIds: people.members
    .filter((member) => member.tenantId !== people.primaryId)
    .map((member) => member.tenantId),
  occupants: people.occupants.map((plan) => ({
    tenantId: plan.person.tenantId,
    plannedStartDate: plan.plannedStartDate,
  })),
  version,
});

/** Digits and phone punctuation only: search by phone. Anything else: by name. */
export const tenantCriteria = (search: string) => {
  const term = search.trim();
  if (!term) return {};

  return /^\+?[\d\s\-.()]+$/.test(term) && phoneDigitCount(term) >= 3
    ? { phone: term }
    : { fullName: term };
};
