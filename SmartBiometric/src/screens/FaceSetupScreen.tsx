import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { registerFace } from '../services/faceService';

type CaptureStep = 'front' | 'left' | 'right';

const stepTitles: Record<CaptureStep, string> = {
  front: 'Ambil gambar muka depan',
  left: 'Pusing sikit ke kiri',
  right: 'Pusing sikit ke kanan',
};

const stepDescriptions: Record<CaptureStep, string> = {
  front: 'Pastikan muka jelas dan berada di tengah frame.',
  left: 'Pusing sedikit ke kiri. Jangan terlalu banyak.',
  right: 'Pusing sedikit ke kanan. Jangan terlalu banyak.',
};

const FaceSetupScreen = ({ navigation, route }: any) => {
  const workerId = route?.params?.workerId;

  const cameraRef = useRef<Camera>(null);
  const device = useCameraDevice('front');

  const [cameraPermission, setCameraPermission] = useState<
    'loading' | 'granted' | 'denied'
  >('loading');
  const [cameraReady, setCameraReady] = useState(false);

  const [currentStep, setCurrentStep] = useState<CaptureStep>('front');
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [leftImage, setLeftImage] = useState<string | null>(null);
  const [rightImage, setRightImage] = useState<string | null>(null);

  const [capturing, setCapturing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const currentImage = useMemo(() => {
    if (currentStep === 'front') return frontImage;
    if (currentStep === 'left') return leftImage;
    return rightImage;
  }, [currentStep, frontImage, leftImage, rightImage]);

  const allImagesCaptured = !!frontImage && !!leftImage && !!rightImage;

  useEffect(() => {
    checkCameraPermission();
  }, []);

  const checkCameraPermission = async () => {
    try {
      const status = Camera.getCameraPermissionStatus();

      if (status === 'granted') {
        setCameraPermission('granted');
        return;
      }

      if (status === 'not-determined') {
        const newStatus = await Camera.requestCameraPermission();
        setCameraPermission(newStatus === 'granted' ? 'granted' : 'denied');
        return;
      }

      setCameraPermission('denied');
    } catch (error) {
      setCameraPermission('denied');
    }
  };

  const getFileUri = (path: string) => {
    if (path.startsWith('file://')) return path;
    return `file://${path}`;
  };

  const saveCapturedImage = (uri: string) => {
    if (currentStep === 'front') {
      setFrontImage(uri);
      setCurrentStep('left');
      return;
    }

    if (currentStep === 'left') {
      setLeftImage(uri);
      setCurrentStep('right');
      return;
    }

    if (currentStep === 'right') {
      setRightImage(uri);
    }
  };

  const handleCapture = async () => {
    if (!cameraRef.current) {
      Alert.alert('Ralat', 'Camera belum tersedia.');
      return;
    }

    if (!cameraReady) {
      Alert.alert('Sabar', 'Camera sedang bersedia.');
      return;
    }

    try {
      setCapturing(true);

      const photo = await cameraRef.current.takePhoto({
        flash: 'off',
      });

      const fileUri = getFileUri(photo.path);
      saveCapturedImage(fileUri);
    } catch (error) {
      Alert.alert('Ralat', 'Gagal ambil gambar. Cuba lagi.');
    } finally {
      setCapturing(false);
    }
  };

  const handleRetakeCurrent = () => {
    if (currentStep === 'front') {
      setFrontImage(null);
      return;
    }

    if (currentStep === 'left') {
      setLeftImage(null);
      return;
    }

    setRightImage(null);
  };

  const handleEditStep = (step: CaptureStep) => {
    setCurrentStep(step);
  };

  const handleSubmit = async () => {
    if (!workerId) {
      Alert.alert('Ralat', 'workerId tiada.');
      return;
    }

    if (!frontImage || !leftImage || !rightImage) {
      Alert.alert('Belum lengkap', 'Sila ambil semua 3 gambar dahulu.');
      return;
    }

    try {
      setSubmitting(true);

      const response = await registerFace({
        workerId,
        frontImage,
        leftImage,
        rightImage,
      });

      if (!response.success) {
        Alert.alert('Gagal', response.message || 'Face registration gagal.');
        return;
      }

      Alert.alert('Berjaya', 'Wajah berjaya didaftarkan.', [
        {
          text: 'OK',
          onPress: () => {
            navigation.replace('HomeScreen', { workerId });
          },
        },
      ]);
    } catch (error) {
      Alert.alert('Ralat', 'Something went wrong semasa submit.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cameraPermission === 'loading') {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.infoText}>Semak camera permission...</Text>
      </SafeAreaView>
    );
  }

  if (cameraPermission === 'denied') {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.title}>Camera permission diperlukan</Text>
        <Text style={styles.infoText}>
          Untuk daftar wajah, app perlukan akses camera.
        </Text>

        <TouchableOpacity style={styles.primaryButton} onPress={checkCameraPermission}>
          <Text style={styles.primaryButtonText}>Cuba Lagi</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => Linking.openSettings()}
        >
          <Text style={styles.secondaryButtonText}>Buka Settings</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (device == null) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.title}>Camera depan tidak dijumpai</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Setup Wajah</Text>
        <Text style={styles.subtitle}>{stepTitles[currentStep]}</Text>
        <Text style={styles.infoText}>{stepDescriptions[currentStep]}</Text>
      </View>

      <View style={styles.cameraWrapper}>
        {!currentImage ? (
          <View style={styles.cameraContainer}>
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={true}
              photo={true}
              onInitialized={() => setCameraReady(true)}
              photoQualityBalance="balanced"
            />

            <View style={styles.overlay}>
              <View style={styles.faceGuide} />
            </View>
          </View>
        ) : (
          <Image source={{ uri: currentImage }} style={styles.previewImage} />
        )}
      </View>

      <View style={styles.stepRow}>
        <TouchableOpacity
          style={[
            styles.stepBadge,
            currentStep === 'front' && styles.stepBadgeActive,
            frontImage && styles.stepBadgeDone,
          ]}
          onPress={() => handleEditStep('front')}
        >
          <Text style={styles.stepBadgeText}>Front</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.stepBadge,
            currentStep === 'left' && styles.stepBadgeActive,
            leftImage && styles.stepBadgeDone,
          ]}
          onPress={() => handleEditStep('left')}
        >
          <Text style={styles.stepBadgeText}>Left</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.stepBadge,
            currentStep === 'right' && styles.stepBadgeActive,
            rightImage && styles.stepBadgeDone,
          ]}
          onPress={() => handleEditStep('right')}
        >
          <Text style={styles.stepBadgeText}>Right</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomArea}>
        {!currentImage ? (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleCapture}
            disabled={capturing}
          >
            <Text style={styles.primaryButtonText}>
              {capturing ? 'Mengambil gambar...' : 'Capture'}
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleRetakeCurrent}
            >
              <Text style={styles.secondaryButtonText}>Ambil Semula</Text>
            </TouchableOpacity>

            {allImagesCaptured ? (
              <TouchableOpacity
                style={[styles.primaryButton, submitting && styles.disabledButton]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                <Text style={styles.primaryButtonText}>
                  {submitting ? 'Submitting...' : 'Submit Face'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => {
                  if (currentStep === 'front' && frontImage) setCurrentStep('left');
                  else if (currentStep === 'left' && leftImage) setCurrentStep('right');
                }}
              >
                <Text style={styles.primaryButtonText}>Next Step</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

export default FaceSetupScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '600',
    color: '#222',
    textAlign: 'center',
  },
  infoText: {
    marginTop: 8,
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    lineHeight: 20,
  },
  cameraWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
    marginTop: 8,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuide: {
    width: 240,
    height: 320,
    borderWidth: 3,
    borderColor: '#fff',
    borderRadius: 140,
    backgroundColor: 'transparent',
  },
  previewImage: {
    flex: 1,
    resizeMode: 'cover',
  },
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 12,
  },
  stepBadge: {
    flex: 1,
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
  },
  stepBadgeActive: {
    backgroundColor: '#c7d2fe',
  },
  stepBadgeDone: {
    backgroundColor: '#bbf7d0',
  },
  stepBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  bottomArea: {
    paddingBottom: 8,
  },
  primaryButton: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#e5e7eb',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#111',
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.7,
  },
});