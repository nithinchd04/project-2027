import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Camera, UploadCloud, ChevronRight, FileText, Zap } from 'lucide-react-native';
import { colors } from '../src/theme/colors';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp, withRepeat, withTiming, useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { uploadDocumentToAI } from '../src/utils/api';
import { documentStore } from '../src/store/documentStore';
import { ActivityIndicator } from 'react-native';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const glowScale = useSharedValue(1);
  const dropzoneScale = useSharedValue(1);
  const [isHovered, setIsHovered] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    glowScale.value = withRepeat(
      withTiming(1.1, { duration: 1500 }),
      -1,
      true
    );
  }, []);

  const animatedGlow = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
    opacity: 1.2 - glowScale.value,
  }));

  const animatedDropzone = useAnimatedStyle(() => ({
    transform: [{ scale: dropzoneScale.value }],
    borderColor: isHovered ? colors.primary : colors.border,
    backgroundColor: isHovered ? 'rgba(15, 82, 186, 0.05)' : colors.background,
  }));

  const processFileAndNavigate = async (fileObj: any) => {
    setIsAnalyzing(true);
    documentStore.currentFile = fileObj;
    try {
      const result = await uploadDocumentToAI(fileObj);
      if (result && result.success) {
        router.push({
          pathname: '/editor',
          params: { summary: result.summary, letter: result.draft_letter }
        });
      }
    } catch (e: any) {
      alert(`Error analyzing document: ${e.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePickDocument = async () => {
    dropzoneScale.value = withSpring(0.95);
    setTimeout(() => { dropzoneScale.value = withSpring(1); }, 150);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled) {
        const asset = result.assets[0];
        const fileToUpload = Platform.OS === 'web' && asset.file ? asset.file : {
            uri: asset.uri,
            name: asset.name,
            type: asset.mimeType || 'application/octet-stream',
        };
        await processFileAndNavigate(fileToUpload);
      }
    } catch (error) {
      console.log('Error picking document:', error);
    }
  };

  // Web-specific Drag and Drop Handlers
  const handleDragOver = (e: any) => {
    e.preventDefault();
    setIsHovered(true);
  };
  const handleDragLeave = (e: any) => {
    e.preventDefault();
    setIsHovered(false);
  };
  const handleDrop = async (e: any) => {
    e.preventDefault();
    setIsHovered(false);
    if (e.nativeEvent?.dataTransfer?.files?.length > 0) {
      const file = e.nativeEvent.dataTransfer.files[0];
      await processFileAndNavigate(file);
    }
  };

  // We only attach these handlers conditionally for web to prevent native type errors
  const dropHandlers = Platform.OS === 'web' ? {
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
  } : {};

  return (
    <>
      <LinearGradient colors={[colors.background, '#F1F5F9', colors.background]} style={styles.container}>
      <Animated.View entering={FadeInDown.duration(1000).delay(100).springify()} style={styles.header}>
        <View style={styles.badge}>
          <Zap size={14} color={colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.badgeText}>AI-Powered Dispute Resolution</Text>
        </View>
        <Text style={styles.title}>Paper<Text style={{ color: colors.primary }}>Trail</Text></Text>
        <Text style={styles.subtitle}>Upload any unfair bill or parking ticket. Our AI analyzes it and drafts a professional legal dispute instantly.</Text>
      </Animated.View>

      <View style={styles.content}>
        <Animated.View entering={FadeInUp.duration(1000).delay(300).springify()} style={styles.infoCard}>
          <View style={styles.cardHeader}>
             <FileText size={20} color={colors.primary} />
             <Text style={styles.infoTitle}>How it works</Text>
          </View>
          <View style={styles.stepsContainer}>
            <View style={styles.stepRow}>
               <View style={styles.stepCircle}><Text style={styles.stepNum}>1</Text></View>
               <Text style={styles.infoText}>Scan or upload the document</Text>
            </View>
            <View style={styles.stepRow}>
               <View style={styles.stepCircle}><Text style={styles.stepNum}>2</Text></View>
               <Text style={styles.infoText}>AI extracts facts & drafts dispute</Text>
            </View>
            <View style={styles.stepRow}>
               <View style={styles.stepCircle}><Text style={styles.stepNum}>3</Text></View>
               <Text style={styles.infoText}>Review, edit & we mail it</Text>
            </View>
          </View>
        </Animated.View>
        
        <Animated.View entering={FadeInUp.duration(1000).delay(500).springify()} style={styles.buttonGroup}>
          <Link href="/camera" asChild>
            <TouchableOpacity style={styles.scanButton} activeOpacity={0.9}>
               <Animated.View style={[styles.glow, animatedGlow]}>
                  <LinearGradient colors={[colors.primaryLight, colors.primary]} style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]} />
               </Animated.View>
               <View style={styles.scanButtonContent}>
                 <Camera color={colors.surface} size={24} style={styles.icon} />
                 <Text style={styles.scanButtonText}>Use Camera Maker</Text>
                 <ChevronRight color={colors.surface} size={20} style={{ position: 'absolute', right: 24 }} />
               </View>
            </TouchableOpacity>
          </Link>

          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or upload existing</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity activeOpacity={1} onPress={handlePickDocument} disabled={isAnalyzing}>
            <Animated.View 
              {...dropHandlers}
              style={[styles.dropzoneContainer, animatedDropzone]}
            >
              {isAnalyzing ? (
                <>
                  <ActivityIndicator size="large" color={colors.primary} style={styles.uploadIcon} />
                  <Text style={styles.dropzoneTitle}>Generative AI analyzing...</Text>
                  <Text style={styles.dropzoneSubtitle}>Extracting text and drafting letter</Text>
                </>
              ) : (
                <>
                  <UploadCloud color={isHovered ? colors.primary : colors.textSecondary} size={32} style={styles.uploadIcon} />
                  <Text style={styles.dropzoneTitle}>
                    {Platform.OS === 'web' ? 'Drag & Drop your file here' : 'Select a File from Device'}
                  </Text>
                  <Text style={styles.dropzoneSubtitle}>Supports PDF, JPG, PNG</Text>
                </>
              )}
            </Animated.View>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </LinearGradient>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
  },
  header: {
    marginTop: 60,
    marginBottom: 20,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 24,
  },
  badgeText: {
    color: colors.primary,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  title: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 48,
    color: colors.text,
    marginBottom: 16,
    letterSpacing: -1.5,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 17,
    color: colors.textSecondary,
    lineHeight: 26,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    maxWidth: 500,
    alignSelf: 'center',
    width: '100%',
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 32,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.06,
    shadowRadius: 30,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  infoTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: colors.text,
    marginLeft: 10,
    letterSpacing: -0.5,
  },
  stepsContainer: {
    gap: 20,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  stepNum: {
    fontFamily: 'Inter_700Bold',
    color: colors.primary,
    fontSize: 14,
  },
  infoText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
    color: colors.text,
  },
  buttonGroup: {
    alignItems: 'center',
    width: '100%',
  },
  scanButton: {
    width: width - 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButtonContent: {
    backgroundColor: colors.text,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    width: '100%',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
    zIndex: 2,
  },
  glow: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    zIndex: 1,
  },
  icon: {
    marginRight: 12,
  },
  scanButtonText: {
    fontFamily: 'Inter_700Bold',
    color: colors.surface,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: 16,
    fontFamily: 'Inter_500Medium',
    color: colors.textSecondary,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  dropzoneContainer: {
    width: width - 48,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIcon: {
    marginBottom: 12,
  },
  dropzoneTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: colors.text,
    marginBottom: 6,
  },
  dropzoneSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: colors.textSecondary,
  },
});
