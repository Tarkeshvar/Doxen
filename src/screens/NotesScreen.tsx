import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  TextInput,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Typography, Spacing, Radius } from "../constants/theme";
import { useApp } from "../context/AppContext";
import { useSidebar } from "../components/Sidebar";
import { Note } from "../types";

type FilterType = "all" | "pinned" | "archived" | "trash";

const formatDate = (ts: number) => {
  const d = new Date(ts);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function NotesScreen({
  navigation,
  initialFilter = "all",
}: {
  navigation: any;
  initialFilter?: FilterType;
}) {
  const insets = useSafeAreaInsets();
  const { openSidebar } = useSidebar();
  const {
    notes,
    createNote,
    trashNote,
    restoreNote,
    deleteNote,
    pinNote,
    archiveNote,
  } = useApp();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>(initialFilter);

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  const filtered = useMemo(() => {
    let list: Note[];
    if (filter === "all") list = notes.filter((n) => n.status === "active");
    else if (filter === "pinned")
      list = notes.filter((n) => n.isPinned && n.status === "active");
    else if (filter === "archived")
      list = notes.filter((n) => n.status === "archived");
    else list = notes.filter((n) => n.status === "trash");
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q),
      );
    }
    return [...list].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return b.updatedAt - a.updatedAt;
    });
  }, [notes, filter, search]);

  const handleNew = () => {
    navigation.navigate("NoteEditor", {});
  };

  const handleLongPress = (note: Note) => {
    const isTrash = note.status === "trash";
    const isArchived = note.status === "archived";
    const actions: any[] = [];
    if (!isTrash)
      actions.push({
        text: note.isPinned ? "Unpin" : "Pin",
        onPress: () => pinNote(note.id),
      });
    if (!isArchived && !isTrash)
      actions.push({ text: "Archive", onPress: () => archiveNote(note.id) });
    if (!isTrash)
      actions.push({
        text: "Move to Trash",
        style: "destructive",
        onPress: () => trashNote(note.id),
      });
    if (isTrash)
      actions.push({ text: "Restore", onPress: () => restoreNote(note.id) });
    // Always show Delete Forever (from trash it's direct, from active it asks)
    actions.push({
      text: "Delete Forever",
      style: "destructive",
      onPress: () =>
        Alert.alert(
          "Delete Forever?",
          "This note will be permanently deleted and cannot be recovered.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Delete",
              style: "destructive",
              onPress: () => deleteNote(note.id),
            },
          ],
        ),
    });
    actions.push({ text: "Cancel", style: "cancel" });
    Alert.alert(note.title || "Untitled", undefined, actions);
  };

  const tabs: { key: FilterType; label: string }[] = [
    { key: "all", label: "All" },
    { key: "pinned", label: "Pinned" },
    { key: "archived", label: "Archived" },
    { key: "trash", label: "Trash" },
  ];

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
      onLongPress={() => handleLongPress(item)}
      activeOpacity={0.75}
    >
      <View style={styles.noteTop}>
        <Text style={styles.noteTitle} numberOfLines={1}>
          {item.title || "Untitled"}
        </Text>
        {item.isPinned && (
          <Ionicons name="pin" size={13} color={Colors.textMuted} />
        )}
        {item.isLocked && (
          <Ionicons name="lock-closed" size={13} color={Colors.textMuted} />
        )}
      </View>
      {!!item.content && (
        <Text style={styles.noteContent} numberOfLines={3}>
          {item.content}
        </Text>
      )}
      <View style={styles.noteMeta}>
        <Text style={styles.noteDate}>{formatDate(item.updatedAt)}</Text>
        {item.wordCount > 0 && (
          <Text style={styles.noteWords}>{item.wordCount}w</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={openSidebar} style={styles.iconBtn}>
          <Ionicons name="menu" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Notes</Text>
        <TouchableOpacity onPress={handleNew} style={styles.iconBtn}>
          <Ionicons name="add" size={26} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search notes…"
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tabs}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, filter === t.key && styles.tabActive]}
            onPress={() => setFilter(t.key)}
          >
            <Text
              style={[styles.tabText, filter === t.key && styles.tabTextActive]}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        renderItem={renderNote}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 80 },
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="document-text-outline"
              size={48}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>No notes</Text>
            <Text style={styles.emptySub}>
              {filter === "all"
                ? "Tap + to create your first note"
                : `No ${filter} notes`}
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={handleNew}
      >
        <Ionicons name="add" size={28} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
  },
  title: {
    fontFamily: Typography.fontBold,
    fontSize: 19,
    color: Colors.textPrimary,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: Typography.fontRegular,
    fontSize: 15,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: {
    fontFamily: Typography.fontMedium,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  tabTextActive: { color: "#FFF" },
  list: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
  noteCard: {
    borderRadius: Radius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  noteTitle: {
    flex: 1,
    fontFamily: Typography.fontSemiBold,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  noteContent: {
    fontFamily: Typography.fontRegular,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  noteMeta: { flexDirection: "row", justifyContent: "space-between" },
  noteDate: {
    fontFamily: Typography.fontRegular,
    fontSize: 11,
    color: Colors.textMuted,
  },
  noteWords: {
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
    textAlign: "center",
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
});
