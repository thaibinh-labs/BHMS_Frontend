/** Titles each run of rows with its Property, as "A · Khu trọ An Bình". */
export const propertyGroups = <
  Row extends {
    propertyId: string;
    propertyCode: string;
    propertyName: string;
  },
>() => ({
  key: (row: Row) => row.propertyId,
  title: (row: Row) => `${row.propertyCode} · ${row.propertyName}`,
});
