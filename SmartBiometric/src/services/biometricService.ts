import { Platform } from 'react-native';
import * as Keychain from 'react-native-keychain';

const BIOMETRIC_SERVICE = 'smartattendance.biometric';

export type BiometricSession = {
  workerId: string;
  refreshToken: string;
};

const authenticationPrompt = {
  title: 'Biometric Login',
  subtitle: 'Authenticate to sign in',
  description: 'Use your biometrics to continue',
  cancel: 'Cancel',
};

export async function getBiometricType() {
  return Keychain.getSupportedBiometryType();
}

export async function hasBiometricSession() {
  return Keychain.hasGenericPassword({
    service: BIOMETRIC_SERVICE,
  });
}

export async function saveBiometricSession(
  workerId: string,
  refreshToken: string,
) {
  const options: Keychain.SetOptions = {
    service: BIOMETRIC_SERVICE,
    accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
    authenticationPrompt,
  };

  if (Platform.OS === 'ios') {
    options.accessible = Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY;
  }

  const result = await Keychain.setGenericPassword(
    workerId,
    refreshToken,
    options,
  );

  return !!result;
}

export async function getBiometricSession(): Promise<BiometricSession | null> {
  const credentials = await Keychain.getGenericPassword({
    service: BIOMETRIC_SERVICE,
    authenticationPrompt,
  });

  if (!credentials) {
    return null;
  }

  return {
    workerId: credentials.username,
    refreshToken: credentials.password,
  };
}

export async function clearBiometricSession() {
  await Keychain.resetGenericPassword({
    service: BIOMETRIC_SERVICE,
  });
}