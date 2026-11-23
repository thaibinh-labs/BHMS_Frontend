import type { StatusTone } from '@/components/data-display';
import type { Translate } from '@/lib/i18n/resources';

import type {
  ChargeStartBasis,
  Contract,
  ContractStatus,
} from '../api/contract-contracts';

// API values stay canonical and are never shown raw; each maps to a translated label.
export const contractStatusLabel = (status: ContractStatus, t: Translate) => {
  switch (status) {
    case 'draft':
      return t('contracts:statusDraft');
    case 'pending_signature':
      return t('contracts:statusPendingSignature');
    case 'active':
      return t('contracts:statusActive');
    case 'ended':
      return t('contracts:statusEnded');
    case 'cancelled':
      return t('contracts:statusCancelled');
  }
};

export const contractStatusTone = (status: ContractStatus): StatusTone => {
  switch (status) {
    case 'draft':
      return 'secondary';
    case 'pending_signature':
      return 'information';
    case 'active':
      return 'success';
    case 'ended':
      return 'secondary';
    case 'cancelled':
      return 'destructive';
  }
};

export const chargeStartBasisLabel = (basis: ChargeStartBasis, t: Translate) =>
  basis === 'contract_start'
    ? t('contracts:chargeFromContractStart')
    : t('contracts:chargeFromActualMoveIn');

export const roomStatusLabel = (
  status: Contract['roomStatus'],
  t: Translate,
) => {
  switch (status) {
    case 'available':
      return t('contracts:roomAvailable');
    case 'pending_move_in':
      return t('contracts:roomPendingMoveIn');
    case 'occupied':
      return t('contracts:roomOccupied');
    case 'inactive':
      return t('contracts:roomInactive');
  }
};

export const occupantStatusLabel = (status: string, t: Translate) => {
  switch (status) {
    case 'planned':
      return t('contracts:occupantPlanned');
    case 'active':
      return t('contracts:occupantActive');
    case 'ended':
      return t('contracts:occupantEnded');
    case 'cancelled':
      return t('contracts:occupantCancelled');
    default:
      return status;
  }
};

export const depositStatusLabel = (status: string, t: Translate) => {
  switch (status) {
    case 'collected':
      return t('contracts:depositCollected');
    case 'held':
      return t('contracts:depositHeld');
    case 'voided':
      return t('contracts:depositVoided');
    default:
      return status;
  }
};

export const depositStatusTone = (status: string): StatusTone =>
  status === 'held'
    ? 'success'
    : status === 'collected'
      ? 'information'
      : 'secondary';

export const depositMethodLabel = (method: string, t: Translate) => {
  switch (method) {
    case 'cash':
      return t('contracts:methodCash');
    case 'bank_transfer':
      return t('contracts:methodBankTransfer');
    default:
      return method;
  }
};

const kinds: Record<string, string> = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'image/gif': 'GIF',
  'image/bmp': 'BMP',
  'image/tiff': 'TIFF',
  'image/heif': 'HEIC',
  'image/heic': 'HEIC',
};

/** The server detects the type from the bytes; this only names it for the user. */
export const attachmentKindLabel = (contentType: string) =>
  kinds[contentType] ?? contentType;

const extensions: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/tiff': 'tiff',
  'image/heif': 'heic',
  'image/heic': 'heic',
};

/** The API keeps no file name, so a download is named by its position. */
export const attachmentDownloadName = (position: number, contentType: string) =>
  `tep-${position}.${extensions[contentType] ?? 'bin'}`;

export type DepositState =
  | 'unset'
  | 'none'
  | 'notCollected'
  | 'collected'
  | 'held';

/** Where the agreed deposit stands: a voided record counts as never collected. */
export const contractDepositState = (
  contract: Pick<Contract, 'deposits' | 'terms'>,
): DepositState => {
  const agreed = contract.terms.agreedDepositAmount;
  if (agreed === null) return 'unset';
  if (agreed === '0') return 'none';
  const live = contract.deposits.find((deposit) => deposit.status !== 'voided');

  return live?.status === 'held'
    ? 'held'
    : live?.status === 'collected'
      ? 'collected'
      : 'notCollected';
};

export const depositStateLabel = (state: DepositState, t: Translate) => {
  switch (state) {
    case 'unset':
      return t('contracts:notProvided');
    case 'none':
      return t('contracts:depositNone');
    case 'notCollected':
      return t('contracts:depositNotCollected');
    case 'collected':
      return t('contracts:depositCollected');
    case 'held':
      return t('contracts:depositHeld');
  }
};

export const depositStateTone = (state: DepositState): StatusTone =>
  state === 'held'
    ? 'success'
    : state === 'collected'
      ? 'information'
      : state === 'notCollected'
        ? 'warning'
        : 'secondary';
