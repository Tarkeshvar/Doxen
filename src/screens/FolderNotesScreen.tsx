import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Typography, Spacing, Radius } from "../constants/theme";
import { useApp } from "../context/AppContext";
import { Note } from "../types";

const FOLDER_COLORS = [
  "#E57373",
  "#81C784",
  "#64B5F6",
  "#FFD54F",
  "#BA68C8",
  "#4DB6AC",
  "#FF8A65",
  "#90A4AE",
];

const formatDate = (ts: number) => {
  const d = new Date(ts);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function FolderNotesScreen({
  navigation,
  route,
}: {
  navigation: any;
  route: any;
}) {
  const insets = useSafeAreaInsets();
  const { folderId, folderName } = route.params;
  const {
    getNotesByFolder,
    createNote,
    folders,
    updateFolder,
    deleteFolder,
    trashNote,
  } = useApp();
  const [showRename, setShowRename] = useState(false);
  const [newName, setNewName] = useState(folderName);
  const [selectedColor, setSelectedColor] = useState(
    folders.find((f) => f.id === folderId)?.color || FOLDER_COLORS[0],
  );

  const notes = useMemo(
    () => getNotesByFolder(folderId).sort((a, b) => b.updatedAt - a.updatedAt),
    [getNotesByFolder, folderId],
  );

  const handleNew = () => {
    navigation.navigate("NoteEditor", { folderId });
  };

  const handleRename = async () => {
    if (!newName.trim()) return;
    await updateFolder(folderId, newName.trim(), selectedColor);
    setShowRename(false);
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Folder",
      `Delete "${folderName}"? Notes will be kept but moved out of this folder.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Folder",
          style: "destructive",
          onPress: async () => {
            await deleteFolder(folderId);
            navigation.goBack();
          },
        },
      ],
    );
  };

  const renderNote = ({ item }: { item: Note }) => (
    <TouchableOpacity
      style={[
        styles.noteCard,
        {
          backgroundColor:
            item.color === "#FFFFFF" ? Colors.surface : item.color,
        },
      ]}
      onPress={() => navigation.navigate("NoteEditor", { noteId: item.id })}
      onLongPress={() =>
        Alert.alert(item.title || "Untitled", undefined, [
          {
            text: "Move to Trash",
            style: "destructive",
            onPress: () => trashNote(item.id),
          },
          { text: "Cancel", style: "cancel" },
        ])
      }
      activeOpacity={0.75}
    >
      <Text style={styles.noteTitle} numberOfLines={1}>
        {item.title || "Untitled"}
      </Text>
      {!!item.content && (
        <Text style={styles.noteContent} numberOfLines={2}>
          {item.content}
        </Text>
      )}
      <Text style={styles.noteDate}>{formatDate(item.updatedAt)}</Text>
    </TouchableOpacity>
  );

  const folder = folders.find((f) => f.id === folderId);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.titleRow}>
          {folder && (
            <View style={[styles.dot, { backgroundColor: folder.color }]} />
          )}
          <Text style={styles.title}>{folder?.name || folderName}</Text>
          <Text style={styles.count}>{notes.length}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => {
              setNewName(folder?.name || folderName);
              setSelectedColor(folder?.color || FOLDER_COLORS[0]);
              setShowRename(true);
            }}
            style={styles.iconBtn}
          >
            <Ionicons
              name="pencil-outline"
              size={20}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
            <Ionicons name="trash-outline" size={20} color={Colors.error} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleNew} style={styles.iconBtn}>
            <Ionicons name="add" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={notes}
        keyExtractor={(i) => i.id}
        renderItem={renderNote}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 80 },
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="folder-open-outline"
              size={48}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>Empty folder</Text>
            <Text style={styles.emptySub}>Tap + to add a note here</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={handleNew}>
              <Text style={styles.emptyBtnText}>New Note</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={handleNew}
      >
        <Ionicons name="add" size={28} color="#FFF" />
      </TouchableOpacity>

      {/* Rename Modal */}
      <Modal
        visible={showRename}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRename(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Edit Folder</Text>
            <TextInput
              style={styles.input}
              value={newName}
              onChangeText={setNewName}
              placeholder="Folder name"
              placeholderTextColor={Colors.textMuted}
              autoFocus
            />
            <Text style={styles.colorLabel}>Color</Text>
            <View style={styles.colorRow}>
              {FOLDER_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    selectedColor === c && styles.colorDotSelected,
                  ]}
                  onPress={() => setSelectedColor(c)}
                />
              ))}
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowRename(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleRename}>
                <Text style={styles.saveBtnText}>Save</Text>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  iconBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
  },
  titleRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  title: {
    fontFamily: Typography.fontBold,
    fontSize: 18,
    color: Colors.textPrimary,
    flex: 1,
  },
  count: {
    fontFamily: Typography.fontRegular,
    fontSize: 13,
    color: Colors.textMuted,
    backgroundColor: Colors.backgroundSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  headerRight: { flexDirection: "row" },
  list: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  noteCard: {
    borderRadius: Radius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteTitle: {
    fontFamily: Typography.fontSemiBold,
    fontSize: 15,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  noteContent: {
    fontFamily: Typography.fontRegular,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: 8,
  },
  noteDate: {
    fontFamily: Typography.fontRegular,
    fontSize: 11,
    color: Colors.textMuted,
  },
  empty: { alignItems: "center", paddingTop: 80 },
  emptyTitle: {
    fontFamily: Typography.fontSemiBold,
    fontSize: 17,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontFamily: Typography.fontRegular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  emptyBtn: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  emptyBtnText: {
    fontFamily: Typography.fontMedium,
    fontSize: 14,
    color: "#FFF",
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modal: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    width: "100%",
  },
  modalTitle: {
    fontFamily: Typography.fontBold,
    fontSize: 18,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    padding: Spacing.md,
    fontFamily: Typography.fontRegular,
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  colorLabel: {
    fontFamily: Typography.fontMedium,
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  colorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: Spacing.xl,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorDotSelected: { borderColor: Colors.primary },
  modalBtns: { flexDirection: "row", gap: Spacing.md },
  cancelBtn: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  cancelBtnText: {
    fontFamily: Typography.fontMedium,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  saveBtn: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    alignItems: "center",
  },
  saveBtnText: {
    fontFamily: Typography.fontMedium,
    fontSize: 15,
    color: "#FFF",
  },
});
