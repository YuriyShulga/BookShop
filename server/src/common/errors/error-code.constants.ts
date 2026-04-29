export const ERROR_CODE = {
  API_PREFIX: 'BookShopApi',
  SEPARATOR: '__',
} as const;

export const buildErrorCode = (shortCode: string): string =>
  `${ERROR_CODE.API_PREFIX}${ERROR_CODE.SEPARATOR}${shortCode}`;
