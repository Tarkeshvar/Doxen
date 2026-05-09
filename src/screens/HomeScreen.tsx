import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Typography, Spacing, Radius } from "../constants/theme";
import { useApp } from "../context/AppContext";
import { useSidebar } from "../components/Sidebar";
import DoxenLogo from "../components/DoxenLogo";

interface Props {
  navigation: any;
  setActiveScreen: (screen: string, filter?: any) => void;
}

export default function HomeScreen({ navigation, setActiveScreen }: Props) {
  const insets = useSafeAreaInsets();
  const { openSidebar } = useSidebar();
  const { getActiveNotes, createNote, folders, getPinnedNotes } = useApp();
  const activeNotes = getActiveNotes();
  const pinnedNotes = getPinnedNotes();
  const recentNotes = activeNotes.slice(0, 5);

  const handleNewNote = () => {
    // Don't pre-create — editor creates the note only when user saves
    navigation.navigate("NoteEditor", {});
  };

  const formatDate = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(ts).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={openSidebar} style={styles.iconBtn}>
          <Ionicons name="menu" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <DoxenLogo size={26} showText />
        <TouchableOpacity
          onPress={handleNewNote}
          style={[styles.iconBtn, styles.addBtn]}
        >
          <Ionicons name="add" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
      >
        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{activeNotes.length}</Text>
            <Text style={styles.statLabel}>Notes</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{folders.length}</Text>
            <Text style={styles.statLabel}>Folders</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{pinnedNotes.length}</Text>
            <Text style={styles.statLabel}>Pinned</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionLabel}>QUICK ACTIONS</Text>
        <View style={styles.quickGrid}>
          {[
            {
              icon: "create-outline",
              label: "New Note",
              sub: "Start writing",
              color: Colors.info,
              action: handleNewNote,
            },
            {
              icon: "layers-outline",
              label: "PDF Tools",
              sub: "Merge, split & more",
              color: Colors.error,
              action: () => setActiveScreen("PdfTools"),
            },
            {
              icon: "documents-outline",
              label: "All Notes",
              sub: `${activeNotes.length} notes`,
              color: Colors.success,
              action: () => setActiveScreen("Notes"),
            },
            {
              icon: "folder-open-outline",
              label: "File Manager",
              sub: "Exports",
              color: Colors.warning,
              action: () => setActiveScreen("FileManager"),
            },
          ].map((a) => (
            <TouchableOpacity
              key={a.label}
              style={styles.quickCard}
              onPress={a.action}
              activeOpacity={0.75}
            >
              <View
                style={[styles.quickIcon, { backgroundColor: a.color + "18" }]}
              >
                <Ionicons name={a.icon as any} size={22} color={a.color} />
              </View>
              <Text style={styles.quickLabel}>{a.label}</Text>
              <Text style={styles.quickSub}>{a.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Notes */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionLabel}>RECENT NOTES</Text>
          {activeNotes.length > 0 && (
            <TouchableOpacity onPress={() => setActiveScreen("Notes")}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          )}
        </View>

        {recentNotes.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="document-text-outline"
              size={38}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>No notes yet</Text>
            <Text style={styles.emptyDesc}>
              Tap + to create your first note
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={handleNewNote}>
              <Text style={styles.emptyBtnText}>Create Note</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.notesList}>
            {recentNotes.map((note) => (
              <TouchableOpacity
                key={note.id}
                style={[
                  styles.noteCard,
                  {
                    backgroundColor:
                      note.color === "#FFFFFF" ? Colors.surface : note.color,
                  },
                ]}
                onPress={() =>
                  navigation.navigate("NoteEditor", { noteId: note.id })
                }
                activeOpacity={0.75}
              >
                <View style={styles.noteTop}>
                  <Text style={styles.noteTitle} numberOfLines={1}>
                    {note.title || "Untitled"}
                  </Text>
                  {note.isPinned && (
                    <Ionicons name="pin" size={12} color={Colors.textMuted} />
                  )}
                </View>
                {!!note.content && (
                  <Text style={styles.noteBody} numberOfLines={2}>
                    {note.content}
                  </Text>
                )}
                <Text style={styles.noteDate}>
                  {formatDate(note.updatedAt)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={handleNewNote}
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
  addBtn: { backgroundColor: Colors.primaryMuted },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statNum: {
    fontFamily: Typography.fontBold,
    fontSize: 24,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontFamily: Typography.fontRegular,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  sectionLabel: {
    fontFamily: Typography.fontMedium,
    fontSize: 11,
    color: Colors.textMuted,
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  seeAll: {
    fontFamily: Typography.fontMedium,
    fontSize: 13,
    color: Colors.info,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  quickCard: {
    width: "47%",
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  quickLabel: {
    fontFamily: Typography.fontSemiBold,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  quickSub: {
    fontFamily: Typography.fontRegular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  notesList: { paddingHorizontal: Spacing.lg, gap: Spacing.md },
  noteCard: {
    borderRadius: Radius.md,
    padding: Spacing.lg,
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
  noteBody: {
    fontFamily: Typography.fontRegular,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: 6,
  },
  noteDate: {
    fontFamily: Typography.fontRegular,
    fontSize: 11,
    color: Colors.textMuted,
  },
  emptyCard: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontFamily: Typography.fontSemiBold,
    fontSize: 17,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
  },
  emptyDesc: {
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
});
