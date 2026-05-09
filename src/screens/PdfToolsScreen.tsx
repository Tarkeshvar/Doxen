import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { Colors, Typography, Spacing, Radius } from '../constants/theme';
import { useSidebar } from '../components/Sidebar';
import { pdfService } from '../services/pdfService';
import { useApp } from '../context/AppContext';

interface SelectedFile { name: string; uri: string; }

function ToolCard({ icon, label, desc, color, onPress }: { icon: string; label: string; desc: string; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.toolCard} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.toolIcon, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>
      <View style={styles.toolInfo}>
        <Text style={styles.toolLabel}>{label}</Text>
        <Text style={styles.toolDesc}>{desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={15} color={Colors.textMuted} />
    </TouchableOpacity>
  );
}

export default function PdfToolsScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const { openSidebar } = useSidebar();
  const { settings } = useApp();

  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('Processing…');
  const [inputModal, setInputModal] = useState({ visible: false, title: '', placeholder: '', resolve: (_: string) => {} });
  const [inputVal, setInputVal] = useState('');
  const [resultModal, setResultModal] = useState({ visible: false, message: '', outputUri: '', outputName: '' });

  const pickPdf = async (): Promise<SelectedFile | null> => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
    if (r.canceled || !r.assets?.[0]) return null;
    return { name: r.assets[0].name, uri: r.assets[0].uri };
  };

  const pickMultiplePdfs = async (): Promise<SelectedFile[]> => {
    const files: SelectedFile[] = [];
    while (true) {
      const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
      if (r.canceled || !r.assets?.[0]) break;
      files.push({ name: r.assets[0].name, uri: r.assets[0].uri });
      if (files.length >= 2) {
        const more = await new Promise<boolean>(res =>
          Alert.alert('Add More?', `${files.length} PDFs selected. Add another?`, [
            { text: 'Done', onPress: () => res(false) },
            { text: 'Add More', onPress: () => res(true) },
          ])
        );
        if (!more) break;
      }
    }
    return files;
  };

  const askInput = (title: string, placeholder: string): Promise<string> =>
    new Promise(resolve => {
      setInputVal('');
      setInputModal({ visible: true, title, placeholder, resolve });
    });

  const run = async (msg: string, task: () => Promise<{ success: boolean; outputUri?: string; outputName?: string; message: string }>) => {
    if (settings.hapticFeedback) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoadingMsg(msg);
    setLoading(true);
    try {
      const result = await task();
      setLoading(false);
      if (result.success && result.outputUri) {
        setResultModal({ visible: true, message: result.message, outputUri: result.outputUri, outputName: result.outputName || 'output.pdf' });
      } else {
        Alert.alert('Error', result.message || 'Something went wrong');
      }
    } catch (e) {
      setLoading(false);
      Alert.alert('Error', String(e));
    }
  };

  const openViewer = (uri: string, name: string) => {
    setResultModal(r => ({ ...r, visible: false }));
    setTimeout(() => navigation.navigate('PdfViewer', { uri, name }), 200);
  };

  const sections = [
    {
      title: 'VIEW & OPEN',
      items: [
        {
          icon: 'eye-outline', label: 'View PDF', desc: 'Open and read any PDF in-app', color: Colors.primary,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            navigation.navigate('PdfViewer', { uri: file.uri, name: file.name });
          },
        },
      ],
    },
    {
      title: 'ORGANIZE',
      items: [
        {
          icon: 'git-merge-outline', label: 'Merge PDFs', desc: 'Combine multiple PDFs into one', color: Colors.info,
          action: async () => {
            const files = await pickMultiplePdfs();
            if (files.length < 2) { Alert.alert('Select at least 2 PDFs'); return; }
            await run('Merging PDFs…', () => pdfService.mergePdfs(files.map(f => f.uri), 'merged.pdf'));
          },
        },
        {
          icon: 'cut-outline', label: 'Split PDF', desc: 'Split into two parts at a page', color: Colors.warning,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            const info = await pdfService.getPdfInfo(file.uri);
            const hint = info ? `"${file.name}" has ${info.pages} pages. Split after page:` : 'Split after page number:';
            const page = await askInput('Split PDF', hint);
            if (!page) return;
            await run('Splitting…', () => pdfService.splitPdf(file.uri, parseInt(page), 'split'));
          },
        },
        {
          icon: 'refresh-outline', label: 'Rotate Pages', desc: 'Rotate all pages 90°, 180° or 270°', color: Colors.success,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            await new Promise<void>(resolve =>
              Alert.alert('Rotate Pages', `File: ${file.name}`, [
                { text: '90°', onPress: async () => { await run('Rotating…', () => pdfService.rotatePdf(file.uri, 90, 'rotated.pdf')); resolve(); } },
                { text: '180°', onPress: async () => { await run('Rotating…', () => pdfService.rotatePdf(file.uri, 180, 'rotated.pdf')); resolve(); } },
                { text: '270°', onPress: async () => { await run('Rotating…', () => pdfService.rotatePdf(file.uri, 270, 'rotated.pdf')); resolve(); } },
                { text: 'Cancel', style: 'cancel', onPress: () => resolve() },
              ])
            );
          },
        },
        {
          icon: 'remove-circle-outline', label: 'Remove Pages', desc: 'Delete specific pages', color: Colors.error,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            const info = await pdfService.getPdfInfo(file.uri);
            const hint = info ? `"${file.name}" has ${info.pages} pages.\nRemove pages (e.g. 1,3,5):` : 'Pages to remove (e.g. 1,3):';
            const pages = await askInput('Remove Pages', hint);
            if (!pages) return;
            const indices = pages.split(',').map(p => parseInt(p.trim()) - 1).filter(n => !isNaN(n) && n >= 0);
            if (!indices.length) { Alert.alert('Invalid', 'Enter page numbers separated by commas'); return; }
            await run('Removing pages…', () => pdfService.removePages(file.uri, indices, 'trimmed.pdf'));
          },
        },
      ],
    },
    {
      title: 'CONVERT',
      items: [
        {
          icon: 'images-outline', label: 'Images → PDF', desc: 'Convert photos into a PDF', color: Colors.info,
          action: async () => {
            const result = await ImagePicker.launchImageLibraryAsync({ allowsMultipleSelection: true, mediaTypes: 'images' as any });
            if (result.canceled || !result.assets.length) return;
            await run('Converting…', () => pdfService.imagesToPdf(result.assets.map(a => a.uri), 'images.pdf'));
          },
        },
        {
          icon: 'archive-outline', label: 'PDFs → ZIP', desc: 'Bundle PDFs into a ZIP file', color: '#6C3483',
          action: async () => {
            const files = await pickMultiplePdfs();
            if (!files.length) return;
            await run('Creating ZIP…', () => pdfService.pdfToZip(files.map(f => f.uri), 'pdfs.zip'));
          },
        },
      ],
    },
    {
      title: 'EDIT',
      items: [
        {
          icon: 'text-outline', label: 'Add Watermark', desc: 'Diagonal text watermark on all pages', color: Colors.info,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            const text = await askInput('Watermark Text', 'e.g. CONFIDENTIAL');
            if (!text.trim()) return;
            await run('Adding watermark…', () => pdfService.watermarkPdf(file.uri, text.trim(), 'watermarked.pdf'));
          },
        },
        {
          icon: 'list-outline', label: 'Add Page Numbers', desc: 'Number all pages at the bottom', color: Colors.success,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            await run('Adding page numbers…', () => pdfService.addPageNumbers(file.uri, 'bottom-center', 'numbered.pdf'));
          },
        },
        {
          icon: 'reorder-two-outline', label: 'Header & Footer', desc: 'Add text to top and bottom of pages', color: Colors.warning,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            const header = await askInput('Header Text', 'Leave blank to skip');
            const footer = await askInput('Footer Text', 'Leave blank to skip');
            if (!header && !footer) return;
            await run('Adding header/footer…', () => pdfService.addHeaderFooter(file.uri, header, footer, 'headerfooter.pdf'));
          },
        },
      ],
    },
    {
      title: 'SECURITY',
      items: [
        {
          icon: 'shield-outline', label: 'Remove Metadata', desc: 'Strip author, title, creator info', color: Colors.error,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            await run('Removing metadata…', () => pdfService.removeMetadata(file.uri, 'clean.pdf'));
          },
        },
        {
          icon: 'lock-open-outline', label: 'Unlock PDF', desc: 'Remove encryption protection', color: Colors.success,
          action: async () => {
            const file = await pickPdf();
            if (!file) return;
            await run('Unlocking…', () => pdfService.unlockPdf(file.uri, 'unlocked.pdf'));
          },
        },
      ],
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={openSidebar} style={styles.iconBtn}>
          <Ionicons name="menu" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>PDF Tools</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {sections.map(sec => (
          <View key={sec.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{sec.title}</Text>
            {sec.items.map(t => (
              <ToolCard key={t.label} icon={t.icon} label={t.label} desc={t.desc} color={t.color} onPress={t.action} />
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Loading */}
      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>{loadingMsg}</Text>
          </View>
        </View>
      </Modal>

      {/* Result */}
      <Modal visible={resultModal.visible} transparent animationType="fade" onRequestClose={() => setResultModal(r => ({ ...r, visible: false }))}>
        <View style={styles.loadingOverlay}>
          <View style={styles.resultBox}>
            <Ionicons name="checkmark-circle" size={44} color={Colors.success} />
            <Text style={styles.resultTitle}>Done!</Text>
            <Text style={styles.resultMsg}>{resultModal.message}</Text>
            <TouchableOpacity style={styles.viewBtn} onPress={() => openViewer(resultModal.outputUri, resultModal.outputName)}>
              <Ionicons name="eye-outline" size={18} color="#FFF" />
              <Text style={styles.viewBtnText}>View PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareBtn2} onPress={async () => { setResultModal(r => ({ ...r, visible: false })); await Sharing.shareAsync(resultModal.outputUri); }}>
              <Ionicons name="share-outline" size={18} color={Colors.primary} />
              <Text style={styles.shareBtnText2}>Share / Save to Files</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setResultModal(r => ({ ...r, visible: false }))}>
              <Text style={styles.doneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Text Input modal */}
      <Modal visible={inputModal.visible} transparent animationType="fade" onRequestClose={() => { setInputModal(m => ({ ...m, visible: false })); inputModal.resolve(''); }}>
        <View style={styles.loadingOverlay}>
          <View style={styles.inputBox}>
            <Text style={styles.inputTitle}>{inputModal.title}</Text>
            <TextInput style={styles.input} placeholder={inputModal.placeholder} placeholderTextColor={Colors.textMuted} value={inputVal} onChangeText={setInputVal} autoFocus keyboardType="default" />
            <View style={styles.inputBtns}>
              <TouchableOpacity style={styles.inputCancel} onPress={() => { setInputModal(m => ({ ...m, visible: false })); inputModal.resolve(''); }}>
                <Text style={styles.inputCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.inputOk} onPress={() => { setInputModal(m => ({ ...m, visible: false })); inputModal.resolve(inputVal); }}>
                <Text style={styles.inputOkText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.full },
  title: { fontFamily: Typography.fontBold, fontSize: 19, color: Colors.textPrimary },
  section: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl },
  sectionTitle: { fontFamily: Typography.fontMedium, fontSize: 11, color: Colors.textMuted, letterSpacing: 0.8, marginBottom: Spacing.md },
  toolCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.lg, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  toolIcon: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  toolInfo: { flex: 1 },
  toolLabel: { fontFamily: Typography.fontSemiBold, fontSize: 15, color: Colors.textPrimary },
  toolDesc: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  loadingOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingBox: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 32, alignItems: 'center', gap: Spacing.md, minWidth: 200 },
  loadingText: { fontFamily: Typography.fontMedium, fontSize: 15, color: Colors.textPrimary },
  resultBox: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.xl, width: '100%', alignItems: 'center', gap: Spacing.md },
  resultTitle: { fontFamily: Typography.fontBold, fontSize: 20, color: Colors.textPrimary },
  resultMsg: { fontFamily: Typography.fontRegular, fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  viewBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.sm, paddingHorizontal: 20, paddingVertical: 12, width: '100%', justifyContent: 'center' },
  viewBtnText: { fontFamily: Typography.fontSemiBold, fontSize: 15, color: '#FFF' },
  shareBtn2: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: 20, paddingVertical: 12, width: '100%', justifyContent: 'center' },
  shareBtnText2: { fontFamily: Typography.fontSemiBold, fontSize: 15, color: Colors.primary },
  doneText: { fontFamily: Typography.fontMedium, fontSize: 14, color: Colors.textMuted },
  inputBox: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.xl, width: '100%' },
  inputTitle: { fontFamily: Typography.fontSemiBold, fontSize: 16, color: Colors.textPrimary, marginBottom: Spacing.md, lineHeight: 22 },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, padding: Spacing.md, fontFamily: Typography.fontRegular, fontSize: 15, color: Colors.textPrimary, marginBottom: Spacing.lg, backgroundColor: Colors.backgroundSecondary },
  inputBtns: { flexDirection: 'row', gap: Spacing.md },
  inputCancel: { flex: 1, padding: 12, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  inputCancelText: { fontFamily: Typography.fontMedium, fontSize: 15, color: Colors.textSecondary },
  inputOk: { flex: 1, padding: 12, borderRadius: Radius.sm, backgroundColor: Colors.primary, alignItems: 'center' },
  inputOkText: { fontFamily: Typography.fontMedium, fontSize: 15, color: '#FFF' },
});
