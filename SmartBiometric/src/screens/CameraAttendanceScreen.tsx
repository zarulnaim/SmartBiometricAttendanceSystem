import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Camera, CameraPermissionStatus, useCameraDevice } from 'react-native-vision-camera';
import { getCurrentLocation } from '../services/locationService';

const CameraAttendanceScreen = () => {
  const cameraRef = useRef<Camera>(null);
  const device = useCameraDevice('front');

  const [permissionStatus, setPermissionStatus] = useState<CameraPermissionStatus | null>(null);
  const [isCameraInitialized, setIsCameraInitialized] = useState(false);
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);
  const [statusText, setStatusText] = useState('Checking camera permission...');
  const [lastPhotoPath, setLastPhotoPath] = useState<string | null>(null);

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);

  useEffect(() => {
    checkCameraPermission();
  }, []);

  const checkCameraPermission = async () => {
    try {
      const currentStatus = Camera.getCameraPermissionStatus();
      setPermissionStatus(currentStatus);

      if (currentStatus === 'granted') {
        setStatusText('Camera permission granted.');
        return;
      }

      if (currentStatus === 'not-determined') {
        setStatusText('Requesting camera permission...');
        const newStatus = await Camera.requestCameraPermission();
        setPermissionStatus(newStatus);

        if (newStatus === 'granted') {
          setStatusText('Camera permission granted.');
        } else {
          setStatusText('Camera permission denied.');
        }
        return;
      }

      setStatusText('Camera permission denied.');
    } catch (error) {
      console.log('Permission error:', error);
      setStatusText('Failed to check camera permission.');
    }
  };

  const requestPermissionAgain = async () => {
    try {
      const newStatus = await Camera.requestCameraPermission();
      setPermissionStatus(newStatus);

      if (newStatus === 'granted') {
        setStatusText('Camera permission granted.');
      } else {
        setStatusText('Camera permission still denied.');
      }
    } catch (error) {
      console.log('Request permission error:', error);
      setStatusText('Failed to request permission.');
    }
  };

  const openSettings = async () => {
    try {
      await Linking.openSettings();
    } catch (error) {
      console.log('Open settings error:', error);
    }
  };

  const handleTakePhotoAndLocation = async () => {
    if (!cameraRef.current) {
      Alert.alert('Error', 'Camera reference is not ready yet.');
      return;
    }

    if (!isCameraInitialized) {
      Alert.alert('Wait', 'Camera is still initializing.');
      return;
    }

    try {
      setIsTakingPhoto(true);
      setStatusText('Capturing photo...');

      const photo = await cameraRef.current.takePhoto({
        flash: 'off',
        enableShutterSound: true,
      });

      setLastPhotoPath(photo.path);
      console.log('Photo path:', photo.path);

      setStatusText('Getting current location...');

      const location = await getCurrentLocation();

      setLatitude(location.latitude);
      setLongitude(location.longitude);
      setAccuracy(location.accuracy);

      console.log('Latitude:', location.latitude);
      console.log('Longitude:', location.longitude);
      console.log('Accuracy:', location.accuracy);

      setStatusText('Photo and location captured successfully.');
    } catch (error: any) {
      console.log('Capture/location error:', error);
      setStatusText('Failed to capture attendance data.');
      Alert.alert('Error', error?.message || 'Something went wrong.');
    } finally {
      setIsTakingPhoto(false);
    }
  };

  if (permissionStatus === null) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.infoText}>Checking permission...</Text>
      </View>
    );
  }

  if (permissionStatus !== 'granted') {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <StatusBar barStyle="dark-content" />
        <Text style={styles.title}>Camera Permission Needed</Text>
        <Text style={styles.infoText}>
          SmartAttendance needs camera access before we can continue.
        </Text>

        <TouchableOpacity style={styles.button} onPress={requestPermissionAgain}>
          <Text style={styles.buttonText}>Request Permission</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={openSettings}>
          <Text style={styles.buttonText}>Open Settings</Text>
        </TouchableOpacity>

        <Text style={styles.smallText}>Current status: {permissionStatus}</Text>
      </SafeAreaView>
    );
  }

  if (device == null) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.infoText}>No front camera device found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        photo={true}
        onInitialized={() => {
          setIsCameraInitialized(true);
          setStatusText('Camera ready.');
          console.log('Camera initialized');
        }}
        onError={(error) => {
          console.log('Camera runtime error:', error);
          setStatusText(`Camera error: ${error.message}`);
        }}
      />

      <View style={styles.overlay}>
        <Text style={styles.headerText}>SmartAttendance Test</Text>
        <Text style={styles.statusText}>{statusText}</Text>

        <Text style={styles.pathText} numberOfLines={2}>
          Photo: {lastPhotoPath ?? 'No photo captured yet'}
        </Text>

        <Text style={styles.pathText}>
          Latitude: {latitude ?? '-'}
        </Text>

        <Text style={styles.pathText}>
          Longitude: {longitude ?? '-'}
        </Text>

        <Text style={styles.pathText}>
          Accuracy: {accuracy ?? '-'}
        </Text>

        <TouchableOpacity
          style={[styles.button, isTakingPhoto && styles.disabledButton]}
          onPress={handleTakePhotoAndLocation}
          disabled={isTakingPhoto}
        >
          <Text style={styles.buttonText}>
            {isTakingPhoto ? 'Processing...' : 'Test Photo + GPS'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default CameraAttendanceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  overlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 16,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    color: '#111',
  },
  headerText: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    color: '#fff',
  },
  infoText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#333',
    marginBottom: 16,
  },
  statusText: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
  },
  pathText: {
    fontSize: 12,
    color: '#ddd',
    marginBottom: 8,
  },
  smallText: {
    marginTop: 16,
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryButton: {
    backgroundColor: '#4b5563',
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});