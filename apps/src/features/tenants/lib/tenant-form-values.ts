import type { FieldPathByValue, Path } from 'react-hook-form';

import type { Tenant } from '../api/tenant-contracts';

/** Inputs are strings; the schema turns blanks into null for the request. */
export type TenantFormValues = {
  fullName: string;
  phone: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  permanentAddress: string;
  occupation: string;
  workplaceOrSchool: string;
  note: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
    email: string;
  };
  identityDocument: {
    type: string;
    number: string;
    issueDate: string;
    issuePlace: string;
  };
};
export type TextPath = FieldPathByValue<TenantFormValues, string>;

export const blankValues: TenantFormValues = {
  fullName: '',
  phone: '',
  email: '',
  gender: '',
  dateOfBirth: '',
  permanentAddress: '',
  occupation: '',
  workplaceOrSchool: '',
  note: '',
  emergencyContact: { name: '', relationship: '', phone: '', email: '' },
  identityDocument: { type: '', number: '', issueDate: '', issuePlace: '' },
};

/** Contract field names to form paths. An unmapped field becomes a form-level message. */
export const serverFields: Record<string, Path<TenantFormValues>> = {
  FullName: 'fullName',
  Phone: 'phone',
  Email: 'email',
  Gender: 'gender',
  DateOfBirth: 'dateOfBirth',
  PermanentAddress: 'permanentAddress',
  Occupation: 'occupation',
  WorkplaceOrSchool: 'workplaceOrSchool',
  Note: 'note',
  'EmergencyContact.Name': 'emergencyContact.name',
  'EmergencyContact.Relationship': 'emergencyContact.relationship',
  'EmergencyContact.Phone': 'emergencyContact.phone',
  'EmergencyContact.Email': 'emergencyContact.email',
  'IdentityDocument.Type': 'identityDocument.type',
  'IdentityDocument.Number': 'identityDocument.number',
  'IdentityDocument.IssueDate': 'identityDocument.issueDate',
  'IdentityDocument.IssuePlace': 'identityDocument.issuePlace',
};

/** The edit form starts from the stored profile. Hidden sensitive values stay blank. */
export const tenantFormValues = (tenant: Tenant): TenantFormValues => ({
  fullName: tenant.fullName,
  phone: tenant.phone ?? '',
  email: tenant.email ?? '',
  gender: tenant.gender ?? '',
  dateOfBirth: tenant.dateOfBirth ?? '',
  permanentAddress: tenant.permanentAddress ?? '',
  occupation: tenant.occupation ?? '',
  workplaceOrSchool: tenant.workplaceOrSchool ?? '',
  note: tenant.note ?? '',
  emergencyContact: {
    name: tenant.emergencyContact?.name ?? '',
    relationship: tenant.emergencyContact?.relationship ?? '',
    phone: tenant.emergencyContact?.phone ?? '',
    email: tenant.emergencyContact?.email ?? '',
  },
  identityDocument: {
    type: tenant.identityDocument?.type ?? '',
    number: tenant.identityDocument?.number ?? '',
    issueDate: tenant.identityDocument?.issueDate ?? '',
    issuePlace: tenant.identityDocument?.issuePlace ?? '',
  },
});
