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
    extra.privacyPolicyUrl ?? 'https://klinkendeklanke.co.za/privacy-policy.html',
  termsOfUseUrl: extra.termsOfUseUrl ?? 'https://klinkendeklanke.co.za/terms-of-use.html',
};
