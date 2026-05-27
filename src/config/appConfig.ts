import Constants from 'expo-constants';

type AppExtra = {
  privacyPolicyUrl?: string;
  termsOfUseUrl?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as AppExtra;

export const APP_CONFIG = {
  name: Constants.expoConfig?.name ?? 'Klinkende Klanke',
  version: Constants.expoConfig?.version ?? '1.0.0',
  privacyPolicyUrl:
    extra.privacyPolicyUrl ?? 'https://klinkende-klanke.co.za/privacy-policy.html',
  termsOfUseUrl: extra.termsOfUseUrl ?? 'https://klinkende-klanke.co.za/terms-of-use.html',
};
