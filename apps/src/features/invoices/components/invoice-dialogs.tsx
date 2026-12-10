import type { Invoice } from '../api/invoice-contracts';

import { AdjustDialog, CancelIssuedDialog } from './invoice-corrections';
import { CancelDraftDialog, IssueDialog } from './invoice-draft-dialogs';
import { RecordPaymentDialog } from './record-payment-dialog';

export type InvoiceDialogKind =
  | 'issue'
  | 'cancel'
  | 'pay'
  | 'adjust'
  | 'cancel-issued';

/** The dialog the invoice page has open, if any. */
export const InvoiceDialogs = ({
  kind,
  propertyId,
  invoice,
  close,
}: {
  kind: InvoiceDialogKind | undefined;
  propertyId: string;
  invoice: Invoice;
  close: () => void;
}) => {
  const props = { propertyId, invoice, close };

  switch (kind) {
    case 'issue':
      return <IssueDialog {...props} />;
    case 'cancel':
      return <CancelDraftDialog {...props} />;
    case 'pay':
      return <RecordPaymentDialog {...props} onRecorded={close} />;
    case 'adjust':
      return <AdjustDialog {...props} />;
    case 'cancel-issued':
      return <CancelIssuedDialog {...props} />;
    default:
      return null;
  }
};
