import { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Platform, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { ArrowLeft } from 'lucide-react-native';
import { colors } from '../src/theme/colors';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming, FadeIn } from 'react-native-reanimated';
import { uploadDocumentToAI } from '../src/utils/api';
import { documentStore } from '../src/store/documentStore';

export default function CameraScreen() {
  const router = useRouter();
  const cameraRef = useRef<any>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const buttonScale = useSharedValue(1);
  const innerOpacity = useSharedValue(1);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));
  const animatedInnerStyle = useAnimatedStyle(() => ({
    opacity: innerOpacity.value,
  }));

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handlePressIn = () => {
    buttonScale.value = withSpring(0.85);
    innerOpacity.value = withTiming(0.6, { duration: 150 });
  };

  const handlePressOut = async () => {
    buttonScale.value = withSpring(1);
    innerOpacity.value = withTiming(1, { duration: 150 });
    
    if (cameraRef.current && !isProcessing) {
      setIsProcessing(true);
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: false,
        });

        const fileObj = Platform.OS === 'web' 
          ? await fetch(photo.uri).then(r => r.blob()) 
          : {
              uri: photo.uri,
              name: 'camera_capture.jpg',
              type: 'image/jpeg',
            };
            
        if (Platform.OS === 'web' && fileObj instanceof Blob) {
            (fileObj as any).name = 'web_capture.jpg';
        }

        documentStore.currentFile = fileObj;
        const result = await uploadDocumentToAI(fileObj);
        if (result && result.success) {
          router.push({
            pathname: '/editor',
            params: { summary: result.summary, letter: result.draft_letter }
          });
        }
      } catch (error: any) {
        alert("Camera Error: " + error.message);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing={Platform.OS === 'web' ? 'front' : 'back'}>
        <View style={styles.overlay}>
          <BlurView intensity={80} tint="dark" style={styles.topBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
              <ArrowLeft color={colors.background} size={28} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Scan Document</Text>
            <View style={{ width: 44 }} />
          </BlurView>
          
          {isProcessing && (
            <Animated.View entering={FadeIn} style={styles.processingOverlay}>
               <ActivityIndicator size="large" color={colors.primary} />
               <Text style={styles.processingText}>AI Extracting Document...</Text>
            </Animated.View>
          )}
          
          <BlurView intensity={80} tint="dark" style={styles.bottomBar}>
            <Animated.View style={[styles.captureRing, animatedButtonStyle]}>
              <TouchableOpacity activeOpacity={1} onPressIn={handlePressIn} onPressOut={handlePressOut}>
                <Animated.View style={[styles.captureInner, animatedInnerStyle]} />
              </TouchableOpacity>
            </Animated.View>
            <Text style={styles.helperText}>Position the document within the frame</Text>
          </BlurView>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 24,
  },
  headerTitle: {
    color: colors.background,
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: -0.5,
  },
  bottomBar: {
    paddingTop: 40,
    paddingBottom: 60,
    alignItems: 'center',
  },
  captureRing: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  captureInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.background,
  },
  helperText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },
  permissionText: {
    fontSize: 18,
    fontFamily: 'Inter_500Medium',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
  },
  permissionButtonText: {
    color: colors.background,
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  processingText: {
    color: colors.background,
    marginTop: 16,
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
});
