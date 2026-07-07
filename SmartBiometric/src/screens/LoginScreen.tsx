import React, { useEffect, useState } from 'react';
import { Alert, Button, Switch, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { login, refreshSession } from '../services/authService';
import {
  clearBiometricSession,
  getBiometricSession,
  getBiometricType,
  hasBiometricSession,
  saveBiometricSession,
} from '../services/biometricService';

export default function LoginScreen({ navigation }: any) {
  const [workerId, setWorkerId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricSaved, setBiometricSaved] = useState(false);
  const [enableBiometric, setEnableBiometric] = useState(false);

  useEffect(() => {
    checkBiometricStatus();
  }, []);

  const checkBiometricStatus = async () => {
    try {
      const biometryType = await getBiometricType();
      const saved = await hasBiometricSession();

      setBiometricAvailable(!!biometryType);
      setBiometricSaved(saved);
    } catch (error) {
      setBiometricAvailable(false);
      setBiometricSaved(false);
    }
  };

  const persistSession = async (authData: {
  workerId: string;
  accessToken: string;
}) => {
  await AsyncStorage.setItem('accessToken', authData.accessToken);
  await AsyncStorage.setItem('workerId', authData.workerId);
};

  const goNext = (authData: {
    workerId: string;
    face_registered: boolean;
  }) => {
    if (!authData.face_registered) {
      navigation.replace('FaceSetupScreen', {
        workerId: authData.workerId,
      });
      return;
    }

    navigation.reset({
      index: 0,
      routes: [{ name: 'HomeScreen' }],
    });
  };

  const handleNormalLogin = async () => {
    if (!workerId || !password) {
      Alert.alert('Error', 'Please enter worker ID and password');
      return;
    }

    try {
      setLoading(true);

      const authData = await login(workerId, password);

      await persistSession(authData);

      if (enableBiometric && biometricAvailable) {
        await saveBiometricSession(authData.workerId, authData.refreshToken);
      }

      if (!enableBiometric) {
        await clearBiometricSession();
      }

      goNext(authData);
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      setBiometricLoading(true);

      const savedSession = await getBiometricSession();

      if (!savedSession) {
        Alert.alert('Error', 'No biometric session found');
        return;
      }

      const authData = await refreshSession(savedSession.refreshToken);

      await persistSession(authData);

      goNext(authData);
    } catch (error: any) {
      Alert.alert(
        'Biometric Login Failed',
        error.message || 'Unable to sign in with biometrics',
      );
    } finally {
      setBiometricLoading(false);
    }
  };

  return (
    <View style={{ padding: 20, gap: 12 }}>
      <TextInput
        placeholder="Worker ID"
        value={workerId}
        onChangeText={setWorkerId}
        autoCapitalize="none"
        style={{ borderWidth: 1, padding: 12, borderRadius: 8 }}
      />

      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={{ borderWidth: 1, padding: 12, borderRadius: 8 }}
      />

      {biometricAvailable && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text>Enable biometric login</Text>
          <Switch
            value={enableBiometric}
            onValueChange={setEnableBiometric}
          />
        </View>
      )}

      <Button
        title={loading ? 'Signing in...' : 'Login'}
        onPress={handleNormalLogin}
        disabled={loading}
      />

      {biometricAvailable && biometricSaved && (
        <Button
          title={biometricLoading ? 'Checking...' : 'Login with Biometrics'}
          onPress={handleBiometricLogin}
          disabled={biometricLoading}
        />
      )}
    </View>
  );
}