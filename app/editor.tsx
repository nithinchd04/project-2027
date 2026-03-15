import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Send, Sparkles, AlertCircle, RefreshCw } from 'lucide-react-native';
import { colors } from '../src/theme/colors';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { documentStore } from '../src/store/documentStore';
import { uploadDocumentToAI } from '../src/utils/api';

export default function EditorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialLetter = (params.letter as string) || '';
  const initialSummary = (params.summary as string) || '';

  const [letter, setLetter] = useState(initialLetter);
  const [summary, setSummary] = useState(initialSummary);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [chatMessage, setChatMessage] = useState('');

  const handleSendChat = async () => {
    if (!chatMessage.trim() || !documentStore.currentFile) return;

    const newHistory: {role: 'user'|'model', text: string}[] = [...chatHistory, { role: 'user', text: chatMessage.trim() }];
    setChatHistory(newHistory);
    setChatMessage('');
    setIsRegenerating(true);

    try {
      const result = await uploadDocumentToAI(documentStore.currentFile, newHistory);
      if (result && result.success) {
        setLetter(result.draft_letter);
        setSummary(result.summary);
        setChatHistory([...newHistory, { role: 'model', text: 'I have updated the drafted letter based on your feedback.' }]);
      }
    } catch (e: any) {
      alert(`Error updating draft: ${e.message}`);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!documentStore.currentFile) {
      alert("No active document found to regenerate.");
      return;
    }
    setIsRegenerating(true);
    try {
      const result = await uploadDocumentToAI(documentStore.currentFile);
      if (result && result.success) {
        setLetter(result.draft_letter);
        setSummary(result.summary);
      }
    } catch (e: any) {
      alert(`Error regenerating draft: ${e.message}`);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <>
      <KeyboardAvoidingView 
        style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <ArrowLeft color={colors.text} size={28} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Review Document</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {summary ? (
          <Animated.View entering={FadeInUp.duration(600).delay(200).springify()} style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Sparkles size={16} color={colors.primary} />
                <Text style={styles.summaryTitle}>AI Strategy</Text>
              </View>
              <TouchableOpacity onPress={handleRegenerate} disabled={isRegenerating} style={{ flexDirection: 'row', alignItems: 'center' }}>
                {isRegenerating ? <ActivityIndicator size="small" color={colors.primary} /> : <RefreshCw size={14} color={colors.primary} />}
                <Text style={{ marginLeft: 4, color: colors.primary, fontSize: 12, fontFamily: 'Inter_500Medium' }}>Regenerate</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.summaryText}>{summary}</Text>
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInUp.duration(600).delay(400).springify()} style={styles.editorContainer}>
          <View style={styles.editorLabelRow}>
            <Text style={styles.editorLabel}>DRAFTED LETTER</Text>
            <AlertCircle size={14} color={colors.textSecondary} />
          </View>
          <TextInput
            style={styles.textInput}
            multiline
            value={letter}
            onChangeText={setLetter}
            placeholder="Your drafted letter will appear here..."
            placeholderTextColor={colors.textSecondary}
          />
        </Animated.View>

        {chatHistory.length > 0 && (
          <View style={styles.chatHistoryContainer}>
            {chatHistory.map((msg, index) => (
              <View key={index} style={[styles.chatBubble, msg.role === 'user' ? styles.userBubble : styles.modelBubble]}>
                <Text style={msg.role === 'user' ? styles.userText : styles.modelText}>{msg.text}</Text>
              </View>
            ))}
          </View>
        )}

        <Animated.View entering={FadeInUp.duration(600).delay(500).springify()} style={styles.chatInputContainer}>
          <TextInput
            style={styles.chatInput}
            value={chatMessage}
            onChangeText={setChatMessage}
            placeholder="Ask AI to refine the draft..."
            placeholderTextColor={colors.textSecondary}
            onSubmitEditing={handleSendChat}
          />
          <TouchableOpacity 
            style={styles.chatSendButton} 
            onPress={handleSendChat}
            disabled={isRegenerating || !chatMessage.trim()}
          >
            {isRegenerating ? <ActivityIndicator size="small" color="#fff" /> : <Send size={16} color="#fff" style={{ marginLeft: -2 }} />}
          </TouchableOpacity>
        </Animated.View>

      </ScrollView>

      <Animated.View entering={FadeInDown.duration(600).delay(600)} style={styles.footer}>
        <TouchableOpacity style={styles.sendButton} activeOpacity={0.8}>
           <LinearGradient colors={[colors.primaryLight, colors.primary]} style={[StyleSheet.absoluteFillObject, { borderRadius: 16 }]} />
          <Send color={colors.surface} size={20} style={{ marginRight: 10 }} />
          <Text style={styles.sendButtonText}>Send Certified Mail</Text>
        </TouchableOpacity>
      </Animated.View>
    </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  iconButton: {
    padding: 8,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 60,
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
  },
  summaryCard: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.2)',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 2,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  summaryTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: colors.primary,
    marginLeft: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
  },
  editorContainer: {
    flex: 1,
    minHeight: 400,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 1,
  },
  editorLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  editorLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  textInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    color: colors.text,
    lineHeight: 26,
    textAlignVertical: 'top',
  },
  footer: {
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    backgroundColor: colors.background,
  },
  sendButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
  },
  sendButtonText: {
    color: colors.surface,
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.3,
  },
  chatHistoryContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chatBubble: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: '85%',
  },
  userBubble: {
    backgroundColor: colors.primary,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  modelBubble: {
    backgroundColor: '#F1F5F9',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  userText: {
    color: '#fff',
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  modelText: {
    color: colors.text,
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  chatInputContainer: {
    flexDirection: 'row',
    marginTop: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: colors.text,
  },
  chatSendButton: {
    backgroundColor: colors.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
});
