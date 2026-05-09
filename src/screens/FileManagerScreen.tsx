import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet, Alert, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Colors, Typography, Spacing, Radius } from '../constants/theme';
import { useSidebar } from '../components/Sidebar';

const EXPORTS_DIR = FileSystem.documentDirectory + 'doxen/exports/';

interface FileItem { name: string; uri: string; size: number; modifiedAt: number; ext: string; }

const formatBytes = (b: number) => b < 1024 ? `${b} B` : b < 1048576 ? `${(b/1024).toFixed(1)} KB` : `${(b/1048576).toFixed(1)} MB`;
const formatDate = (ts: number) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });

function getFileStyle(ext: string): { icon: string; color: string } {
  switch (ext.toLowerCase()) {
    case 'pdf': return { icon: 'document-text', color: '#C0392B' };
    case 'txt': return { icon: 'document-outline', color: Colors.info };
    case 'html': return { icon: 'code-outline', color: Colors.warning };
    case 'md': return { icon: 'logo-markdown', color: Colors.success };
    case 'zip': return { icon: 'archive', color: '#6C3483' };
    default: return { icon: 'document', color: Colors.textTertiary };
  }
}

export default function FileManagerScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const { openSidebar } = useSidebar();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [totalSize, setTotalSize] = useState(0);

  const loadFiles = useCallback(async () => {
    try {
      const dirInfo = await FileSystem.getInfoAsync(EXPORTS_DIR);
      if (!dirInfo.exists) { await FileSystem.makeDirectoryAsync(EXPORTS_DIR, { intermediates: true }); setFiles([]); return; }
      const names = await FileSystem.readDirectoryAsync(EXPORTS_DIR);
      const items: FileItem[] = [];
      for (const name of names) {
        try {
          const uri = EXPORTS_DIR + name;
          const info = await FileSystem.getInfoAsync(uri, { size: true }) as any;
          if (info.exists && !info.isDirectory) {
            items.push({ name, uri, size: info.size || 0, modifiedAt: info.modificationTime ? info.modificationTime * 1000 : Date.now(), ext: name.split('.').pop() || '' });
          }
        } catch {}
      }
      items.sort((a, b) => b.modifiedAt - a.modifiedAt);
      setFiles(items);
      setTotalSize(items.reduce((s, f) => s + f.size, 0));
    } catch (e) { console.error('Load files error', e); }
  }, []);

  useEffect(() => { loadFiles(); }, []);
  const onRefresh = async () => { setRefreshing(true); await loadFiles(); setRefreshing(false); };

  const handlePress = (file: FileItem) => {
    const isPdf = file.ext.toLowerCase() === 'pdf';
    const actions: any[] = [];
    if (isPdf) {
      actions.push({ text: '👁  View PDF', onPress: () => navigation.navigate('PdfViewer', { uri: file.uri, name: file.name }) });
    }
    actions.push({
      text: 'Share / Open in App',
      onPress: async () => { try { await Sharing.shareAsync(file.uri); } catch (e) { Alert.alert('Error', String(e)); } },
    });
    actions.push({
      text: 'Delete', style: 'destructive',
      onPress: () => Alert.alert('Delete File', `Delete "${file.name}"?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => { await FileSystem.deleteAsync(file.uri); loadFiles(); } },
      ]),
    });
    actions.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(file.name, `${formatBytes(file.size)} · ${formatDate(file.modifiedAt)}`, actions);
  };

  const handleClearAll = () => {
    if (!files.length) return;
    Alert.alert('Clear All Exports', `Delete all ${files.length} files?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete All', style: 'destructive', onPress: async () => { for (const f of files) { try { await FileSystem.deleteAsync(f.uri); } catch {} } loadFiles(); } },
    ]);
  };

  const renderFile = ({ item }: { item: FileItem }) => {
    const { icon, color } = getFileStyle(item.ext);
    return (
      <TouchableOpacity style={styles.fileCard} onPress={() => handlePress(item)} activeOpacity={0.75}>
        <View style={[styles.fileIcon, { backgroundColor: color + '18' }]}>
          <Ionicons name={icon as any} size={24} color={color} />
        </View>
        <View style={styles.fileInfo}>
          <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.fileMeta}>{formatBytes(item.size)} · {formatDate(item.modifiedAt)}</Text>
        </View>
        <TouchableOpacity onPress={() => Sharing.shareAsync(item.uri)} style={styles.shareBtn}>
          <Ionicons name="share-outline" size={18} color={Colors.textSecondary} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={openSidebar} style={styles.iconBtn}>
          <Ionicons name="menu" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>File Manager</Text>
          {files.length > 0 && <Text style={styles.sub}>{files.length} files · {formatBytes(totalSize)}</Text>}
        </View>
        <TouchableOpacity onPress={handleClearAll} style={styles.iconBtn} disabled={!files.length}>
          <Ionicons name="trash-outline" size={22} color={files.length ? Colors.error : Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {files.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="folder-open-outline" size={56} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No exported files</Text>
          <Text style={styles.emptySub}>Files you export from Notes or PDF Tools will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={files}
          keyExtractor={i => i.uri}
          renderItem={renderFile}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.full },
  title: { fontFamily: Typography.fontBold, fontSize: 19, color: Colors.textPrimary },
  sub: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textSecondary },
  list: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  fileCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.lg, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  fileIcon: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  fileInfo: { flex: 1 },
  fileName: { fontFamily: Typography.fontMedium, fontSize: 14, color: Colors.textPrimary },
  fileMeta: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  shareBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontFamily: Typography.fontSemiBold, fontSize: 17, color: Colors.textPrimary, marginTop: Spacing.md },
  emptySub: { fontFamily: Typography.fontRegular, fontSize: 14, color: Colors.textSecondary, marginTop: 4, textAlign: 'center', lineHeight: 22 },
});
