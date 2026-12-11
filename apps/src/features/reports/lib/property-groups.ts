type PropertyNames = readonly {
  propertyId: string;
  code: string;
  name: string;
}[];

/** Titles each run of rows with its Property, as "A · Khu trọ An Bình" once the name is known. */
export const propertyGroups = <
  Row extends { propertyId: string; propertyCode: string },
>(
  properties: PropertyNames = [],
) => ({
  key: (row: Row) => row.propertyId,
  title: (row: Row) => {
    const property = properties.find(
      (item) => item.propertyId === row.propertyId,
    );

    return property ? `${property.code} · ${property.name}` : row.propertyCode;
  },
});
