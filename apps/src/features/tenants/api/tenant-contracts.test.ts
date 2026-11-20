import {
  attachmentFileProblem,
  attachmentMaxBytes,
  businessToday,
  hasSensitiveValue,
  isPreviewable,
  tenantCreateSchema,
  tenantSchema,
  tenantSearchSchema,
  tenantEndLinkSchema,
  tenantLinkSchema,
  tenantScopeSearchSchema,
  tenantSummarySchema,
  tenantUpdateSchema,
} from './tenant-contracts';

const id = '6f0c0000-0000-4000-8000-000000000001';
const propertyId = '1a2b0000-0000-4000-8000-000000000001';

const blankForm = {
  fullName: 'Nguyễn Văn An',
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

const issues = (input: unknown) => {
  const result = tenantCreateSchema.safeParse(input);

  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
};

test('only the full name is required; blank optional fields and objects become null', () => {
  const value = tenantCreateSchema.parse({ ...blankForm, fullName: '  An  ' });

  expect(value).toEqual({
    fullName: 'An',
    phone: null,
    email: null,
    gender: null,
    dateOfBirth: null,
    permanentAddress: null,
    occupation: null,
    workplaceOrSchool: null,
    note: null,
    emergencyContact: null,
    identityDocument: null,
  });
  expect(hasSensitiveValue(value)).toBe(false);
  expect(issues({ ...blankForm, fullName: '   ' })).toEqual(['fullName']);
  expect(tenantCreateSchema.parse(value)).toEqual(value);
});

test('field rules follow the contract', () => {
  expect(issues({ ...blankForm, fullName: 'a'.repeat(201) })).toEqual([
    'fullName',
  ]);
  expect(issues({ ...blankForm, phone: '+84 (90) 123-45.67' })).toEqual([]);
  expect(issues({ ...blankForm, phone: '090+1234' })).toEqual(['phone']);
  expect(issues({ ...blankForm, phone: '1-2' })).toEqual(['phone']);
  expect(issues({ ...blankForm, email: 'a b@c' })).toEqual(['email']);
  expect(issues({ ...blankForm, gender: 'Male' })).toEqual(['gender']);
  expect(issues({ ...blankForm, occupation: 'a\tb' })).toEqual(['occupation']);
  expect(issues({ ...blankForm, note: 'line 1\r\nline 2' })).toEqual([]);
  expect(issues({ ...blankForm, occupation: 'line 1\nline 2' })).toEqual([
    'occupation',
  ]);
});

test('dates cannot be after today in Asia/Ho_Chi_Minh, and issue date follows birth', () => {
  // 17:30 UTC is already the next day in Ho Chi Minh City (UTC+7).
  expect(businessToday(new Date('2026-11-16T17:30:00Z'))).toBe('2026-11-17');
  expect(businessToday(new Date('2026-11-16T16:59:00Z'))).toBe('2026-11-16');

  expect(issues({ ...blankForm, dateOfBirth: '2999-01-01' })).toEqual([
    'dateOfBirth',
  ]);
  expect(
    issues({
      ...blankForm,
      dateOfBirth: '2000-05-01',
      identityDocument: {
        type: 'CCCD',
        number: '0790',
        issueDate: '2000-04-30',
        issuePlace: '',
      },
    }),
  ).toEqual(['identityDocument.issueDate']);
});

test('nested objects need their required parts once any part is entered', () => {
  expect(
    issues({
      ...blankForm,
      emergencyContact: {
        name: 'Bình',
        relationship: '',
        phone: '',
        email: '',
      },
    }),
  ).toEqual(['emergencyContact.phone']);
  expect(
    issues({
      ...blankForm,
      emergencyContact: {
        name: '',
        relationship: 'Mẹ',
        phone: '090',
        email: '',
      },
    }),
  ).toEqual(['emergencyContact.name']);
  expect(
    issues({
      ...blankForm,
      identityDocument: {
        type: '',
        number: '079',
        issueDate: '',
        issuePlace: '',
      },
    }),
  ).toEqual(['identityDocument.type']);
  const value = tenantCreateSchema.parse({
    ...blankForm,
    identityDocument: {
      type: 'CCCD',
      number: ' 079099000123 ',
      issueDate: '',
      issuePlace: '',
    },
  });
  expect(value.identityDocument).toEqual({
    type: 'CCCD',
    number: '079099000123',
    issueDate: null,
    issuePlace: null,
  });
  expect(hasSensitiveValue(value)).toBe(true);
});

test('search criteria are trimmed, blank becomes null and phone needs 3 digits', () => {
  expect(tenantSearchSchema.parse({ fullName: ' an ', phone: '' })).toEqual({
    fullName: 'an',
    phone: null,
    documentNumber: null,
    page: 1,
    pageSize: 20,
  });
  expect(tenantSearchSchema.safeParse({ phone: '09' }).success).toBe(false);
  expect(tenantSearchSchema.safeParse({ pageSize: 101 }).success).toBe(false);
});

test('reads keep absent (not visible) apart from null (not provided)', () => {
  const visibleNull = tenantSchema.parse({
    id,
    propertyId,
    status: 'active',
    version: 3,
    createdAt: '2026-11-16T00:00:00Z',
    shared: false,
    fullName: 'An',
    phone: null,
    email: null,
    gender: null,
    occupation: null,
    workplaceOrSchool: null,
    note: null,
    emergencyContact: null,
    dateOfBirth: null,
    permanentAddress: null,
    identityDocument: null,
  });
  expect('identityDocument' in visibleNull).toBe(true);
  expect(visibleNull.identityDocument).toBeNull();

  const hidden = tenantSchema.parse({
    id,
    propertyId,
    status: 'active',
    version: 3,
    createdAt: '2026-11-16T00:00:00Z',
    shared: false,
    fullName: 'An',
    phone: '0901',
  });
  expect('identityDocument' in hidden).toBe(false);
  expect('dateOfBirth' in hidden).toBe(false);

  expect(
    tenantSummarySchema.safeParse({
      id,
      fullName: 'An',
      status: 'gone',
      version: 1,
    }).success,
  ).toBe(false);
});

test('update is the create body plus a version and a trimmed reason', () => {
  const body = { ...blankForm, version: 3, reason: '  Sửa tên  ' };
  const value = tenantUpdateSchema.parse(body);

  expect(value).toMatchObject({ fullName: 'Nguyễn Văn An', version: 3 });
  expect(value.reason).toBe('Sửa tên');
  expect(value.identityDocument).toBeNull();
  expect(tenantUpdateSchema.parse(value)).toEqual(value);

  const failing = (input: unknown) => {
    const result = tenantUpdateSchema.safeParse(input);

    return result.success
      ? []
      : result.error.issues.map((i) => i.path.join('.'));
  };

  expect(failing({ ...body, reason: '   ' })).toEqual(['reason']);
  expect(failing({ ...body, reason: 'a'.repeat(501) })).toEqual(['reason']);
  expect(failing({ ...body, version: 0 })).toEqual(['version']);
  expect(failing({ ...body, fullName: '   ' })).toEqual(['fullName']);
});

test('update keeps the issue-date rule', () => {
  const result = tenantUpdateSchema.safeParse({
    ...blankForm,
    version: 1,
    reason: 'Sửa',
    dateOfBirth: '2000-01-02',
    identityDocument: {
      type: 'CCCD',
      number: '1',
      issueDate: '2000-01-01',
      issuePlace: '',
    },
  });

  expect(result.success).toBe(false);
});

test('the scope search needs one criterion', () => {
  expect(tenantScopeSearchSchema.safeParse({ fullName: '  ' }).success).toBe(
    false,
  );
  expect(tenantScopeSearchSchema.safeParse({}).success).toBe(false);
  expect(tenantScopeSearchSchema.safeParse({ phone: '0901' }).success).toBe(
    true,
  );
  expect(
    tenantScopeSearchSchema.parse({ documentNumber: ' ab1 ' }).documentNumber,
  ).toBe('ab1');
});

test('link and end-link carry the version, and the reason is optional', () => {
  expect(tenantLinkSchema.parse({ version: 4 })).toEqual({ version: 4 });
  expect(tenantLinkSchema.safeParse({ version: 0 }).success).toBe(false);
  expect(tenantEndLinkSchema.parse({ version: 4, reason: '  ' })).toEqual({
    version: 4,
    reason: null,
  });
  expect(
    tenantEndLinkSchema.parse({ version: 4, reason: ' Chuyển đi ' }).reason,
  ).toBe('Chuyển đi');
  expect(
    tenantEndLinkSchema.safeParse({ version: 4, reason: 'a'.repeat(501) })
      .success,
  ).toBe(false);
});

test('an attachment file is checked by name and size before any upload', () => {
  const file = (name: string, size = 10) => ({ name, size });

  expect(attachmentFileProblem(file('front.JPG'))).toBeNull();
  expect(attachmentFileProblem(file('scan.heic'))).toBeNull();
  expect(attachmentFileProblem(file('id.pdf', attachmentMaxBytes))).toBeNull();
  expect(attachmentFileProblem(file('empty.png', 0))).toBe('empty');
  expect(attachmentFileProblem(file('big.png', attachmentMaxBytes + 1))).toBe(
    'tooLarge',
  );
  expect(attachmentFileProblem(file('page.html'))).toBe('unsupported');
  expect(attachmentFileProblem(file('noextension'))).toBe('unsupported');
});

test('only formats a browser can draw are previewed', () => {
  expect(isPreviewable('image/png')).toBe(true);
  expect(isPreviewable('image/heif')).toBe(false);
  expect(isPreviewable('image/tiff')).toBe(false);
  expect(isPreviewable('application/pdf')).toBe(false);
});

test('attachments follow the same absent-or-present rule as other sensitive members', () => {
  const base = {
    id,
    propertyId,
    status: 'active',
    version: 3,
    createdAt: '2026-11-16T00:00:00Z',
    shared: false,
    fullName: 'An',
  };

  expect('attachments' in tenantSchema.parse(base)).toBe(false);
  expect(
    tenantSchema.parse({
      ...base,
      attachments: [{ side: 'front', contentType: 'image/png', size: 5 }],
    }).attachments,
  ).toHaveLength(1);
  expect(
    tenantSchema.safeParse({
      ...base,
      attachments: [{ side: 'middle', contentType: 'image/png', size: 5 }],
    }).success,
  ).toBe(false);
});
