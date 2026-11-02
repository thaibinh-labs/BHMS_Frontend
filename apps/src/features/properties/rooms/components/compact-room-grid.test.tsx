import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import type { RoomRead } from '@/features/properties/api/room-contracts';
import { CompactRoomGrid } from '@/features/properties/rooms/components/compact-room-grid';

const base: RoomRead = {
  id: '50000000-0000-4000-8000-000000000001',
  propertyId: '10000000-0000-4000-8000-000000000001',
  code: '101',
  typeLabel: 'Studio',
  status: 'available',
  buildingId: null,
  floorId: null,
  propertyCode: 'P',
  propertyName: 'Property',
  buildingCode: null,
  buildingName: null,
  floorCode: null,
  floorName: null,
  area: null,
  currentRentalAmount: '1',
  capacity: 1,
  version: 1,
  currentOccupantCount: null,
};

test('Structure tiles expose code, type and textual status without changing Detail navigation', () => {
  render(
    <MemoryRouter>
      <CompactRoomGrid
        items={[
          base,
          {
            ...base,
            id: '50000000-0000-4000-8000-000000000002',
            code: 'ROOM-CODE-WITH-32-CHARACTERS-12345',
            typeLabel: 'A long room type with additional descriptive text',
            status: 'pending_move_in',
          },
        ]}
        returnTo="/app/properties"
      />
    </MemoryRouter>,
  );
  const room = screen.getByRole('link', { name: 'Phòng 101 · Phòng độc lập' });
  expect(room).toHaveAccessibleDescription('Studio Trống');
  expect(room).toHaveAttribute(
    'href',
    expect.stringContaining(`/rooms/${base.id}`),
  );
  expect(
    screen.getByText('ROOM-CODE-WITH-32-CHARACTERS-12345'),
  ).toBeInTheDocument();
  expect(
    screen.getByText('A long room type with additional descriptive text'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('missing or whitespace type uses the existing neutral no-data convention', () => {
  render(
    <MemoryRouter>
      <CompactRoomGrid
        items={[
          { ...base, typeLabel: '   ' },
          {
            ...base,
            id: '50000000-0000-4000-8000-000000000002',
            code: '102',
            typeLabel: undefined as unknown as string,
          },
        ]}
        returnTo="/app/properties"
        create={{
          label: 'Thêm phòng độc lập',
          disabled: true,
          onClick: vi.fn(),
          focusKey: 'add',
          reasonId: 'reason',
        }}
      />
      <p id="reason">Vị trí phải đang hoạt động.</p>
    </MemoryRouter>,
  );
  expect(screen.getAllByText('Chưa có dữ liệu')).toHaveLength(2);
  expect(
    screen.getByRole('link', { name: 'Phòng 101 · Phòng độc lập' }),
  ).toHaveAccessibleDescription('Chưa có dữ liệu Trống');
  expect(
    screen.getByRole('button', { name: 'Thêm phòng độc lập' }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Thêm phòng độc lập' }),
  ).toHaveAccessibleDescription('Vị trí phải đang hoạt động.');
});
