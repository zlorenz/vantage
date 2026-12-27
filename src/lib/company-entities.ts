/**
 * Canonical company facts for Vantage Pictures.
 *
 * The Our Company page and Organization JSON-LD both read from this file so
 * registration numbers, addresses, and legal names cannot drift apart.
 * Visible labels live in messages/en.json; only the facts themselves live here.
 */

/** Hong Kong operating company — primary legal entity, trading as Vantage Pictures. */
export const HONG_KONG_COMPANY = {
  legalName: 'Top Boy Limited',
  registeredBusinessName: 'Vantage Pictures',
  companyType: 'Limited company',
  incorporated: '6 December 2018',
  businessRegistrationNumber: '70161303',
  companyNumber: '2774171',
  natureOfBusiness: 'Video production',
  registeredAddress:
    'Rooms 1703-1704, 17/F, Tung Chiu Commercial Centre, 193 Lockhart Road, Wan Chai, Hong Kong',
} as const;

/** Vietnam operating company — handles projects for clients in Vietnam. */
export const VIETNAM_COMPANY = {
  legalName: 'Vantage Pictures Company Limited',
  vietnameseName: 'Công ty TNHH Hình Ảnh Vantage',
  alternateName: 'Vantage Pictures Co., Ltd.',
  companyType: 'Limited liability company',
  registered: '23 March 2020',
  foundingDate: '2020-03-23',
  taxId: '0316209174',
  registeredActivities: 'Advertising, film and video production',
  office: '67/26 Hoàng Hoa Thám, Gia Định, Ho Chi Minh City, Vietnam',
} as const;

/** schema.org PostalAddress for the Ho Chi Minh City office. */
export const VIETNAM_OFFICE_ADDRESS = {
  '@type': 'PostalAddress' as const,
  streetAddress: '67/26 Hoàng Hoa Thám, Gia Định',
  addressLocality: 'Ho Chi Minh City',
  addressCountry: 'VN',
};

/**
 * schema.org PostalAddress for the Hong Kong registered office.
 * addressCountry is HK as required for the Organization identifier block.
 */
export const HONG_KONG_OFFICE_ADDRESS = {
  '@type': 'PostalAddress' as const,
  streetAddress:
    'Rooms 1703-1704, 17/F, Tung Chiu Commercial Centre, 193 Lockhart Road',
  addressLocality: 'Wan Chai',
  addressCountry: 'HK',
};

/**
 * Default office used by ProfessionalService JSON-LD.
 * Kept as the Ho Chi Minh City address that previously lived in structured-data.ts.
 */
export const OFFICE_ADDRESS = VIETNAM_OFFICE_ADDRESS;

/** Stable JSON-LD @id values. */
export const ORGANIZATION_ID = 'https://vantage.pictures/#organization';
export const VIETNAM_COMPANY_ID = 'https://vantage.pictures/#vietnam-company';
