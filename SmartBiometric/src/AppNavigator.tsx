import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from './screens/LoginScreen';
import FaceSetupScreen from './screens/FaceSetupScreen';
import HomeScreen from './screens/HomeScreen';
import CameraAttendanceScreen from './screens/CameraAttendanceScreen';

export type RootStackParamList = {
  LoginScreen: undefined;
  FaceSetupScreen: { workerId: string };
  HomeScreen: { workerId: string };
  CameraAttendanceScreen: { workerId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="LoginScreen"
        screenOptions={{
          headerTitleAlign: 'center',
        }}
      >
        <Stack.Screen
          name="LoginScreen"
          component={LoginScreen}
          options={{ title: 'Login' }}
        />
        <Stack.Screen
          name="FaceSetupScreen"
          component={FaceSetupScreen}
          options={{ title: 'Face Setup', gestureEnabled: false }}
        />
        <Stack.Screen
          name="HomeScreen"
          component={HomeScreen}
          options={{ title: 'Home', headerBackVisible: false }}
        />
        <Stack.Screen
          name="CameraAttendanceScreen"
          component={CameraAttendanceScreen}
          options={{ title: 'Attendance Camera' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;