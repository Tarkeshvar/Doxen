import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  TouchableWithoutFeedback,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  Colors,
  Typography,
  Spacing,
  Radius,
  NOTE_COLORS,
} from "../constants/theme";
import { useApp } from "../context/AppContext";
import { noteService } from "../services/noteService";
import * as Sharing from "expo-sharing";

const FONT_SIZES = [12, 14, 16, 18, 20, 22, 24];

function TbBtn({
  icon,
  label,
  active,
  onPress,
}: {
  icon?: string;
  label?: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.tbBtn, active && styles.tbBtnActive]}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
    >
      {icon ? (
        <Ionicons
          name={icon as any}
          size={19}
          color={active ? Colors.primary : Colors.textSecondary}
        />
      ) : (
        <Text style={[styles.tbLabel, active && styles.tbLabelActive]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export default function NoteEditorScreen({
  navigation,
  route,
}: {
  navigation: any;
  route: any;
}) {
  const insets = useSafeAreaInsets();
  const { notes, createNote, updateNote, trashNote, settings, folders } =
    useApp();
  const noteId: string | undefined = route.params?.noteId;
  const folderIdParam: string | undefined = route.params?.folderId;
  const existing = noteId ? notes.find((n) => n.id === noteId) : null;

  const [currentId, setCurrentId] = useState<string | undefined>(noteId);
  const [title, setTitle] = useState(existing?.title || "");
  const [content, setContent] = useState(existing?.content || "");
  const [color, setColor] = useState(existing?.color || "#FFFFFF");
  const [folderId, setFolderId] = useState(
    existing?.folderId || folderIdParam || "",
  );
  const [fontSize, setFontSize] = useState(settings.fontSize || 16);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [textAlign, setTextAlign] = useState<"left" | "center" | "right">(
    "left",
  );
  const [hasChanges, setHasChanges] = useState(false);
  const [wordCount, setWordCount] = useState(existing?.wordCount || 0);
  const [charCount, setCharCount] = useState(existing?.charCount || 0);
  const [showColors, setShowColors] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showFR, setShowFR] = useState(false);
  const [showFolderPicker, setShowFolderPicker] = useState(false);
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [exporting, setExporting] = useState(false);
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const contentRef = useRef<TextInput>(null);

  const countWords = (text: string) =>
    text.trim() ? text.trim().split(/\s+/).length : 0;

  const doSave = useCallback(
    async (t: string, c: string, col: string, fid: string, id?: string) => {
      const wc = countWords(c);
      if (id) {
        await updateNote(id, {
          title: t || "Untitled",
          content: c,
          color: col,
          folderId: fid || undefined,
          wordCount: wc,
          charCount: c.length,
        });
      } else {
        const note = await createNote({
          title: t || "Untitled",
          content: c,
          color: col,
          folderId: fid || undefined,
          wordCount: wc,
          charCount: c.length,
        });
        setCurrentId(note.id);
        return note.id;
      }
      setHasChanges(false);
    },
    [updateNote, createNote],
  );

  // Save on back — no auto-save
  // Note: beforeRemove listener below handles the actual save prompt.
  // This button just triggers goBack which fires beforeRemove.
  const handleBack = () => {
    navigation.goBack();
  };

  const handleSave = async () => {
    await doSave(title, content, color, folderId, currentId);
    setHasChanges(false);
    if (settings.hapticFeedback)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Saved", "Note saved successfully.");
  };

  const change = (field: "title" | "content", val: string) => {
    if (field === "title") {
      setTitle(val);
    } else {
      setContent(val);
      const wc = countWords(val);
      setWordCount(wc);
      setCharCount(val.length);
    }
    setHasChanges(true);
  };

  const handleExport = async (type: "txt" | "pdf" | "html" | "md") => {
    setShowMenu(false);
    setExporting(true);
    try {
      let id = currentId;
      if (!id) {
        id = (await doSave(
          title,
          content,
          color,
          folderId,
          undefined,
        )) as string;
      } else {
        await doSave(title, content, color, folderId, id);
      }
      const note = {
        ...notesRef.current.find((n) => n.id === id)!,
        title: title || "Untitled",
        content,
        color,
        wordCount,
        charCount,
      };
      let uri = "";
      if (type === "txt") uri = await noteService.exportNoteAsTxt(note);
      else if (type === "pdf") uri = await noteService.exportNoteAsPdf(note);
      else if (type === "html") uri = await noteService.exportNoteAsHtml(note);
      else uri = await noteService.exportNoteAsMarkdown(note);
      await Sharing.shareAsync(uri);
    } catch (e: any) {
      Alert.alert("Export Failed", e.message || "Could not export note.");
    } finally {
      setExporting(false);
    }
  };

  const handleFindReplace = () => {
    if (!findText.trim()) {
      Alert.alert("Enter text to find");
      return;
    }
    const count = content.split(findText).length - 1;
    if (count === 0) {
      Alert.alert("Not Found", `"${findText}" was not found.`);
      return;
    }
    const updated = content.split(findText).join(replaceText);
    setContent(updated);
    setWordCount(countWords(updated));
    setCharCount(updated.length);
    setHasChanges(true);
    setShowFR(false);
    Alert.alert("Done", `Replaced ${count} occurrence(s)`);
  };

  const insertAtCursor = (text: string) => {
    const newContent = content + text;
    setContent(newContent);
    setWordCount(countWords(newContent));
    setCharCount(newContent.length);
    setHasChanges(true);
  };

  const sizeIdx = FONT_SIZES.indexOf(fontSize);
  const nextSize = () =>
    setFontSize(FONT_SIZES[(sizeIdx + 1) % FONT_SIZES.length]);
  const bgColor = color !== "#FFFFFF" ? color : Colors.background;

  // Intercept hardware back button on Android
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e: any) => {
      if (!hasChanges) return;
      e.preventDefault();
      Alert.alert("Save Note?", "You have unsaved changes.", [
        {
          text: "Discard",
          style: "destructive",
          onPress: () => navigation.dispatch(e.data.action),
        },
        {
          text: "Save & Exit",
          onPress: async () => {
            await doSave(title, content, color, folderId, currentId);
            navigation.dispatch(e.data.action);
          },
        },
      ]);
    });
    return unsubscribe;
  }, [
    navigation,
    hasChanges,
    title,
    content,
    color,
    folderId,
    currentId,
    doSave,
  ]);

  const formatDate = (ts?: number) => {
    if (!ts) return "";
    return new Date(ts).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: bgColor }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 4 }]}>
        <TouchableOpacity
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.headerBtn}
        >
          <Ionicons name="arrow-back" size={23} color={Colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          {settings.showWordCount && (
            <Text style={styles.metaText}>
              {wordCount}w · {charCount}c
            </Text>
          )}
          {hasChanges && <Text style={styles.unsaved}>● unsaved</Text>}
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={handleSave}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            style={[
              styles.headerBtn,
              styles.saveBtn,
              !hasChanges && styles.saveBtnDisabled,
            ]}
            disabled={!hasChanges}
          >
            <Ionicons
              name="save-outline"
              size={20}
              color={hasChanges ? Colors.surface : Colors.textMuted}
            />
            <Text
              style={[
                styles.saveBtnText,
                !hasChanges && { color: Colors.textMuted },
              ]}
            >
              Save
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowMenu(true)}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            style={styles.headerBtn}
          >
            <Ionicons
              name="ellipsis-vertical"
              size={22}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Editor area */}
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          style={styles.titleInput}
          placeholder="Title"
          placeholderTextColor={Colors.textMuted}
          value={title}
          onChangeText={(v) => change("title", v)}
          returnKeyType="next"
          onSubmitEditing={() => contentRef.current?.focus()}
        />
        {existing?.updatedAt && (
          <Text style={styles.dateLabel}>{formatDate(existing.updatedAt)}</Text>
        )}
        <TextInput
          ref={contentRef}
          style={[
            styles.contentInput,
            {
              fontSize,
              fontWeight: isBold ? "700" : "400",
              fontStyle: isItalic ? "italic" : "normal",
              textDecorationLine: isUnderline ? "underline" : "none",
              textAlign,
            },
          ]}
          placeholder="Start writing…"
          placeholderTextColor={Colors.textMuted}
          value={content}
          onChangeText={(v) => change("content", v)}
          multiline
          textAlignVertical="top"
          scrollEnabled={false}
        />
        <View style={{ height: 160 }} />
      </ScrollView>

      {/* Toolbar */}
      <View
        style={[styles.toolbar, { paddingBottom: Math.max(insets.bottom, 8) }]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toolbarInner}
        >
          <TouchableOpacity style={styles.tbBtn} onPress={nextSize}>
            <Text style={styles.tbSizeText}>{fontSize}</Text>
          </TouchableOpacity>
          <View style={styles.tbDivider} />
          <TbBtn
            label="B"
            active={isBold}
            onPress={() => setIsBold((v) => !v)}
          />
          <TbBtn
            label="I"
            active={isItalic}
            onPress={() => setIsItalic((v) => !v)}
          />
          <TbBtn
            label="U"
            active={isUnderline}
            onPress={() => setIsUnderline((v) => !v)}
          />
          <View style={styles.tbDivider} />
          <TbBtn
            icon="reorder-two-outline"
            active={textAlign === "left"}
            onPress={() => setTextAlign("left")}
          />
          <TbBtn
            icon="menu-outline"
            active={textAlign === "center"}
            onPress={() => setTextAlign("center")}
          />
          <TbBtn
            icon="reorder-four-outline"
            active={textAlign === "right"}
            onPress={() => setTextAlign("right")}
          />
          <View style={styles.tbDivider} />
          <TbBtn icon="list-outline" onPress={() => insertAtCursor("\n• ")} />
          <TbBtn
            icon="list-circle-outline"
            onPress={() => insertAtCursor("\n1. ")}
          />
          <TbBtn
            icon="remove-outline"
            onPress={() => insertAtCursor("\n---\n")}
          />
          <View style={styles.tbDivider} />
          <TbBtn
            icon="color-palette-outline"
            onPress={() => setShowColors(true)}
          />
          <TbBtn
            icon="folder-outline"
            onPress={() => setShowFolderPicker(true)}
          />
          <TbBtn icon="search-outline" onPress={() => setShowFR(true)} />
        </ScrollView>
      </View>

      {/* ── Color Picker Modal ── */}
      <Modal
        visible={showColors}
        transparent
        animationType="slide"
        onRequestClose={() => setShowColors(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowColors(false)}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback>
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>Note Color</Text>
                <View style={styles.colorGrid}>
                  {NOTE_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[
                        styles.swatch,
                        { backgroundColor: c },
                        color === c && styles.swatchSelected,
                      ]}
                      onPress={() => {
                        setColor(c);
                        setHasChanges(true);
                        setShowColors(false);
                      }}
                    />
                  ))}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ── Folder Picker Modal ── */}
      <Modal
        visible={showFolderPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFolderPicker(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowFolderPicker(false)}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback>
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>Move to Folder</Text>
                <TouchableOpacity
                  style={styles.folderOpt}
                  onPress={() => {
                    setFolderId("");
                    setHasChanges(true);
                    setShowFolderPicker(false);
                  }}
                >
                  <Ionicons
                    name="document-outline"
                    size={17}
                    color={Colors.textSecondary}
                  />
                  <Text style={styles.folderOptText}>No Folder</Text>
                  {!folderId && (
                    <Ionicons
                      name="checkmark"
                      size={17}
                      color={Colors.primary}
                    />
                  )}
                </TouchableOpacity>
                {folders.map((f) => (
                  <TouchableOpacity
                    key={f.id}
                    style={styles.folderOpt}
                    onPress={() => {
                      setFolderId(f.id);
                      setHasChanges(true);
                      setShowFolderPicker(false);
                    }}
                  >
                    <View
                      style={[styles.folderDot, { backgroundColor: f.color }]}
                    />
                    <Text style={styles.folderOptText}>{f.name}</Text>
                    {folderId === f.id && (
                      <Ionicons
                        name="checkmark"
                        size={17}
                        color={Colors.primary}
                      />
                    )}
                  </TouchableOpacity>
                ))}
                {folders.length === 0 && (
                  <Text style={styles.noFolders}>
                    No folders — create one in Settings.
                  </Text>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ── More Menu ── */}
      <Modal
        visible={showMenu}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMenu(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowMenu(false)}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback>
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>Options</Text>
                {[
                  {
                    icon: "document-text-outline",
                    label: "Export as TXT",
                    onPress: () => handleExport("txt"),
                  },
                  {
                    icon: "document-outline",
                    label: "Export as PDF",
                    onPress: () => handleExport("pdf"),
                  },
                  {
                    icon: "code-outline",
                    label: "Export as HTML",
                    onPress: () => handleExport("html"),
                  },
                  {
                    icon: "logo-markdown",
                    label: "Export as Markdown",
                    onPress: () => handleExport("md"),
                  },
                  {
                    icon: "search-outline",
                    label: "Find & Replace",
                    onPress: () => {
                      setShowMenu(false);
                      setShowFR(true);
                    },
                  },
                  {
                    icon: "trash-outline",
                    label: "Move to Trash",
                    danger: true,
                    onPress: () => {
                      setShowMenu(false);
                      Alert.alert("Move to Trash", "Move this note to trash?", [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Trash",
                          style: "destructive",
                          onPress: async () => {
                            if (currentId) await trashNote(currentId);
                            navigation.goBack();
                          },
                        },
                      ]);
                    },
                  },
                ].map((item, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.menuItem}
                    onPress={item.onPress}
                    disabled={exporting}
                  >
                    <Ionicons
                      name={item.icon as any}
                      size={20}
                      color={
                        (item as any).danger
                          ? Colors.error
                          : Colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.menuLabel,
                        (item as any).danger && { color: Colors.error },
                      ]}
                    >
                      {exporting && item.label.startsWith("Export")
                        ? "Exporting…"
                        : item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ── Find & Replace ── */}
      <Modal
        visible={showFR}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFR(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowFR(false)}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback>
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>Find & Replace</Text>
                <TextInput
                  style={styles.frInput}
                  placeholder="Find text…"
                  placeholderTextColor={Colors.textMuted}
                  value={findText}
                  onChangeText={setFindText}
                />
                <TextInput
                  style={[styles.frInput, { marginTop: 8 }]}
                  placeholder="Replace with…"
                  placeholderTextColor={Colors.textMuted}
                  value={replaceText}
                  onChangeText={setReplaceText}
                />
                <View style={styles.frBtns}>
                  <TouchableOpacity
                    style={styles.frCancelBtn}
                    onPress={() => setShowFR(false)}
                  >
                    <Text style={styles.frCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.frOkBtn}
                    onPress={handleFindReplace}
                  >
                    <Text style={styles.frOkText}>Replace All</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  headerBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
  },
  headerCenter: { flex: 1, alignItems: "center", gap: 2 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: {
    fontFamily: Typography.fontRegular,
    fontSize: 11,
    color: Colors.textMuted,
  },
  unsaved: {
    fontFamily: Typography.fontRegular,
    fontSize: 11,
    color: Colors.warning,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    width: "auto",
    gap: 4,
  },
  saveBtnDisabled: { backgroundColor: Colors.primaryMuted },
  saveBtnText: {
    fontFamily: Typography.fontMedium,
    fontSize: 13,
    color: Colors.surface,
  },
  scroll: { flex: 1, paddingHorizontal: Spacing.lg },
  titleInput: {
    fontFamily: Typography.fontBold,
    fontSize: 22,
    color: Colors.textPrimary,
    paddingVertical: Spacing.lg,
    paddingHorizontal: 0,
  },
  dateLabel: {
    fontFamily: Typography.fontRegular,
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  contentInput: {
    fontFamily: Typography.fontRegular,
    color: Colors.textPrimary,
    lineHeight: 26,
    minHeight: 300,
    paddingHorizontal: 0,
  },
  toolbar: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingTop: 6,
  },
  toolbarInner: { paddingHorizontal: Spacing.sm, alignItems: "center", gap: 2 },
  tbBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.xs,
  },
  tbBtnActive: { backgroundColor: Colors.primaryMuted },
  tbLabel: {
    fontFamily: Typography.fontBold,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  tbLabelActive: { color: Colors.primary },
  tbSizeText: {
    fontFamily: Typography.fontBold,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  tbDivider: {
    width: 1,
    height: 22,
    backgroundColor: Colors.border,
    marginHorizontal: 4,
  },
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: Spacing.xl,
    paddingBottom: 36,
    gap: Spacing.sm,
  },
  sheetTitle: {
    fontFamily: Typography.fontSemiBold,
    fontSize: 17,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.md },
  swatch: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  swatchSelected: { borderWidth: 3, borderColor: Colors.primary },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  menuLabel: {
    fontFamily: Typography.fontRegular,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  folderOpt: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  folderDot: { width: 11, height: 11, borderRadius: 6 },
  folderOptText: {
    flex: 1,
    fontFamily: Typography.fontMedium,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  noFolders: {
    fontFamily: Typography.fontRegular,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.lg,
  },
  frInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontFamily: Typography.fontRegular,
    fontSize: 15,
    color: Colors.textPrimary,
    backgroundColor: Colors.backgroundSecondary,
  },
  frBtns: { flexDirection: "row", gap: Spacing.md, marginTop: Spacing.sm },
  frCancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  frCancelText: {
    fontFamily: Typography.fontMedium,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  frOkBtn: {
    flex: 1,
    padding: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    alignItems: "center",
  },
  frOkText: { fontFamily: Typography.fontMedium, fontSize: 15, color: "#FFF" },
});
