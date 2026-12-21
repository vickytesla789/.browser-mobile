import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.retinax.browser.mobile',
  appName: '.BROWSER',
  webDir: 'dist',
  android: {
    allowMixedContent: true
  }
};

export default config;
