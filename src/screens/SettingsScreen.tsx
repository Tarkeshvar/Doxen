import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Switch, Alert, Modal, TextInput, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { NoteFolder } from '../types';

const FOLDER_COLORS = ['#E57373','#81C784','#64B5F6','#FFD54F','#BA68C8','#4DB6AC','#FF8A65','#90A4AE'];

function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function Row({ icon, label, desc, right, onPress, danger }: { icon?: string; label: string; desc?: string; right?: React.ReactNode; onPress?: () => void; danger?: boolean }) {
  const inner = (
    <View style={styles.row}>
      {icon && <Ionicons name={icon as any} size={19} color={danger ? Colors.error : Colors.textSecondary} style={{ marginRight: Spacing.md }} />}
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, danger && { color: Colors.error }]}>{label}</Text>
        {desc && <Text style={styles.rowDesc}>{desc}</Text>}
      </View>
      {right}
      {onPress && !right && <Ionicons name="chevron-forward" size={15} color={Colors.textMuted} />}
    </View>
  );
  return onPress ? <TouchableOpacity onPress={onPress} activeOpacity={0.7}>{inner}</TouchableOpacity> : inner;
}

function Div() { return <View style={styles.divider} />; }

export default function SettingsScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, clearAllData, folders, createFolder, updateFolder, deleteFolder, getNotesByFolder, getActiveNotes } = useApp();

  const [showFolderModal, setShowFolderModal] = useState(false);
  const [editingFolder, setEditingFolder] = useState<NoteFolder | null>(null);
  const [folderName, setFolderName] = useState('');
  const [folderColor, setFolderColor] = useState(FOLDER_COLORS[0]);

  const openCreate = () => { setEditingFolder(null); setFolderName(''); setFolderColor(FOLDER_COLORS[0]); setShowFolderModal(true); };
  const openEdit = (f: NoteFolder) => { setEditingFolder(f); setFolderName(f.name); setFolderColor(f.color); setShowFolderModal(true); };

  const handleSaveFolder = async () => {
    if (!folderName.trim()) return;
    if (editingFolder) await updateFolder(editingFolder.id, folderName.trim(), folderColor);
    else await createFolder(folderName.trim(), folderColor);
    setShowFolderModal(false);
  };

  const handleDeleteFolder = (f: NoteFolder) => {
    const cnt = getNotesByFolder(f.id).length;
    Alert.alert('Delete Folder', `Delete "${f.name}"?${cnt > 0 ? ` ${cnt} note(s) will be unfiled.` : ''}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteFolder(f.id) },
    ]);
  };

  const handleClearData = () => {
    Alert.alert('Clear All Data', 'This permanently deletes ALL notes and folders. Cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete Everything', style: 'destructive', onPress: async () => { await clearAllData(); Alert.alert('Done', 'All data cleared.'); } },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing.lg, paddingBottom: insets.bottom + 32 }}>

        {/* Editor Settings */}
        <Text style={styles.sectionTitle}>EDITOR</Text>
        <Card>
          <Row label="Editor Font Size" desc="Text size when writing notes"
            right={
              <View style={styles.seg}>
                {([14, 16, 18] as const).map(s => (
                  <TouchableOpacity key={s} style={[styles.segItem, settings.fontSize === s && styles.segActive]} onPress={() => updateSettings({ fontSize: s })}>
                    <Text style={[styles.segText, settings.fontSize === s && styles.segTextActive]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            }
          />
          <Div />
          <Row label="Show Word Count" desc="Live word & character count in editor"
            right={<Switch value={settings.showWordCount} onValueChange={v => updateSettings({ showWordCount: v })} trackColor={{ false: Colors.border, true: Colors.primary }} thumbColor={Colors.surface} />}
          />
          <Div />
          <Row label="Haptic Feedback" desc="Vibration on save and actions"
            right={<Switch value={settings.hapticFeedback} onValueChange={v => updateSettings({ hapticFeedback: v })} trackColor={{ false: Colors.border, true: Colors.primary }} thumbColor={Colors.surface} />}
          />
        </Card>

        {/* Folders */}
        <Text style={styles.sectionTitle}>FOLDERS</Text>
        <Card>
          {folders.length === 0 && (
            <View style={styles.emptyFolderRow}>
              <Text style={styles.emptyFolderText}>No folders yet. Create one to organize your notes.</Text>
            </View>
          )}
          {folders.map((f, i) => {
            const cnt = getNotesByFolder(f.id).length;
            return (
              <View key={f.id}>
                <View style={styles.folderRow}>
                  <View style={[styles.dot, { backgroundColor: f.color }]} />
                  <Text style={styles.folderName}>{f.name}</Text>
                  <Text style={styles.folderCount}>{cnt} note{cnt !== 1 ? 's' : ''}</Text>
                  <TouchableOpacity onPress={() => openEdit(f)} style={styles.folderBtn}>
                    <Ionicons name="pencil-outline" size={17} color={Colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteFolder(f)} style={styles.folderBtn}>
                    <Ionicons name="trash-outline" size={17} color={Colors.error} />
                  </TouchableOpacity>
                </View>
                {i < folders.length - 1 && <Div />}
              </View>
            );
          })}
          {folders.length > 0 && <Div />}
          <TouchableOpacity style={styles.addFolderRow} onPress={openCreate}>
            <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
            <Text style={styles.addFolderText}>New Folder</Text>
          </TouchableOpacity>
        </Card>

        {/* Support / Data */}
        <Text style={styles.sectionTitle}>SUPPORT & DATA</Text>
        <Card>
          <Row icon="mail-outline" label="Contact Support" desc="infinityxmani@gmail.com" onPress={() => Linking.openURL('mailto:infinityxmani@gmail.com')} />
          <Div />
          <Row icon="shield-outline" label="Privacy Policy" onPress={() => navigation.navigate('PrivacyPolicy')} />
          <Div />
          <Row icon="information-circle-outline" label="About Doxen" onPress={() => navigation.navigate('About')} />
          <Div />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Storage</Text>
              <Text style={styles.rowDesc}>{getActiveNotes().length} active notes · {folders.length} folders · 100% local</Text>
            </View>
          </View>
          <Div />
          <Row icon="trash-outline" label="Clear All Data" desc="Permanently delete all notes and folders" onPress={handleClearData} danger />
        </Card>

        <Text style={styles.version}>Doxen v1.0.0 · Offline · No ads · No tracking</Text>
      </ScrollView>

      {/* Folder Modal */}
      <Modal visible={showFolderModal} transparent animationType="fade" onRequestClose={() => setShowFolderModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editingFolder ? 'Edit Folder' : 'New Folder'}</Text>
            <TextInput
              style={styles.modalInput}
              value={folderName}
              onChangeText={setFolderName}
              placeholder="Folder name"
              placeholderTextColor={Colors.textMuted}
              autoFocus
              maxLength={30}
            />
            <Text style={styles.colorLabel}>Color</Text>
            <View style={styles.colorRow}>
              {FOLDER_COLORS.map(c => (
                <TouchableOpacity key={c} style={[styles.colorDot, { backgroundColor: c }, folderColor === c && styles.colorDotSel]} onPress={() => setFolderColor(c)} />
              ))}
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowFolderModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, !folderName.trim() && { opacity: 0.4 }]} onPress={handleSaveFolder} disabled={!folderName.trim()}>
                <Text style={styles.saveText}>{editingFolder ? 'Save' : 'Create'}</Text>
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
  sectionTitle: { fontFamily: Typography.fontMedium, fontSize: 11, color: Colors.textMuted, letterSpacing: 0.8, marginTop: Spacing.xl, marginBottom: Spacing.sm },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: 14, minHeight: 54 },
  rowLabel: { fontFamily: Typography.fontMedium, fontSize: 15, color: Colors.textPrimary },
  rowDesc: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginHorizontal: Spacing.lg },
  seg: { flexDirection: 'row', borderRadius: Radius.xs, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Colors.background },
  segActive: { backgroundColor: Colors.primary },
  segText: { fontFamily: Typography.fontMedium, fontSize: 13, color: Colors.textSecondary },
  segTextActive: { color: '#FFF' },
  emptyFolderRow: { padding: Spacing.lg },
  emptyFolderText: { fontFamily: Typography.fontRegular, fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  folderRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: 12, gap: Spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  folderName: { flex: 1, fontFamily: Typography.fontMedium, fontSize: 15, color: Colors.textPrimary },
  folderCount: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textMuted },
  folderBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  addFolderRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: 14 },
  addFolderText: { fontFamily: Typography.fontMedium, fontSize: 15, color: Colors.primary },
  version: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textMuted, textAlign: 'center', marginTop: Spacing.xl },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.xl, width: '100%' },
  modalTitle: { fontFamily: Typography.fontBold, fontSize: 18, color: Colors.textPrimary, marginBottom: Spacing.lg },
  modalInput: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, padding: Spacing.md, fontFamily: Typography.fontRegular, fontSize: 16, color: Colors.textPrimary, marginBottom: Spacing.lg },
  colorLabel: { fontFamily: Typography.fontMedium, fontSize: 13, color: Colors.textSecondary, marginBottom: Spacing.sm },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: Spacing.xl },
  colorDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  colorDotSel: { borderColor: Colors.primary },
  modalBtns: { flexDirection: 'row', gap: Spacing.md },
  cancelBtn: { flex: 1, padding: 13, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelText: { fontFamily: Typography.fontMedium, fontSize: 15, color: Colors.textSecondary },
  saveBtn: { flex: 1, padding: 13, borderRadius: Radius.sm, backgroundColor: Colors.primary, alignItems: 'center' },
  saveText: { fontFamily: Typography.fontMedium, fontSize: 15, color: '#FFF' },
});
