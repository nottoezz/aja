import Constants from 'expo-constants';

export const APP_CONFIG = {
  name: Constants.expoConfig?.name ?? 'Klinkende Klanke',
  version: Constants.expoConfig?.version ?? '',
  privacyPolicyUrl: 'https://klinkende-klanke.co.za/privacy-policy.html',
  termsOfUseUrl: 'https://klinkende-klanke.co.za/terms-of-use.html',
};
