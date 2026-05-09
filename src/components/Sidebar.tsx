import React, { createContext, useContext, useRef, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import DoxenLogo from './DoxenLogo';
import { Colors, Typography, Spacing, Radius } from '../constants/theme';
import { useApp } from '../context/AppContext';

const { width: W } = Dimensions.get('window');
const SW = W * 0.78;

interface SidebarCtx { isOpen: boolean; openSidebar: () => void; closeSidebar: () => void; }
const SidebarContext = createContext<SidebarCtx>({ isOpen: false, openSidebar: () => {}, closeSidebar: () => {} });
export const useSidebar = () => useContext(SidebarContext);

interface Props {
  children: React.ReactNode;
  activeScreen: string;
  setActiveScreen: (screen: string, filter?: 'all' | 'pinned' | 'archived' | 'trash') => void;
  onNavigate: (screen: string) => void;
}

export function SidebarProvider({ children, activeScreen, setActiveScreen, onNavigate }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const tx = useRef(new Animated.Value(-SW)).current;
  const ov = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const { folders, getActiveNotes, getNotesByFolder, settings } = useApp();

  const openSidebar = useCallback(() => {
    setIsOpen(true);
    if (settings.hapticFeedback) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.parallel([
      Animated.timing(tx, { toValue: 0, duration: 270, useNativeDriver: true }),
      Animated.timing(ov, { toValue: 0.4, duration: 270, useNativeDriver: true }),
    ]).start();
  }, [settings.hapticFeedback]);

  const closeSidebar = useCallback(() => {
    Animated.parallel([
      Animated.timing(tx, { toValue: -SW, duration: 240, useNativeDriver: true }),
      Animated.timing(ov, { toValue: 0, duration: 240, useNativeDriver: true }),
    ]).start(() => setIsOpen(false));
  }, []);

  const go = useCallback((screen: string, filter?: 'all' | 'pinned' | 'archived' | 'trash') => {
    closeSidebar();
    setTimeout(() => {
      if (['Settings', 'PrivacyPolicy', 'About'].includes(screen)) onNavigate(screen);
      else setActiveScreen(screen, filter);
    }, 160);
  }, [closeSidebar, onNavigate, setActiveScreen]);

  const mainItems = [
    { icon: 'home-outline', label: 'Home', screen: 'Home' },
    { icon: 'document-text-outline', label: 'All Notes', screen: 'Notes' },
    { icon: 'layers-outline', label: 'PDF Tools', screen: 'PdfTools' },
    { icon: 'folder-open-outline', label: 'File Manager', screen: 'FileManager' },
  ];

  const appItems = [
    { icon: 'settings-outline', label: 'Settings', screen: 'Settings' },
    { icon: 'shield-outline', label: 'Privacy Policy', screen: 'PrivacyPolicy' },
    { icon: 'information-circle-outline', label: 'About', screen: 'About' },
  ];

  const activeNotes = getActiveNotes();

  return (
    <SidebarContext.Provider value={{ isOpen, openSidebar, closeSidebar }}>
      <View style={{ flex: 1 }}>
        {children}
        {isOpen && (
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: ov, zIndex: 10 }]}>
            <TouchableOpacity style={StyleSheet.absoluteFill} onPress={closeSidebar} activeOpacity={1} />
          </Animated.View>
        )}
        <Animated.View
          style={[styles.sidebar, { width: SW, transform: [{ translateX: tx }], paddingTop: insets.top }]}
          pointerEvents={isOpen ? 'auto' : 'none'}
        >
          <View style={styles.header}>
            <DoxenLogo size={30} showText />
            <TouchableOpacity onPress={closeSidebar} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Main */}
            <View style={styles.section}>
              {mainItems.map(item => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.navItem, activeScreen === item.screen && styles.navActive]}
                  onPress={() => go(item.screen)}
                  activeOpacity={0.7}
                >
                  <Ionicons name={item.icon as any} size={18} color={activeScreen === item.screen ? Colors.primary : Colors.textSecondary} />
                  <Text style={[styles.navLabel, activeScreen === item.screen && styles.navLabelActive]}>{item.label}</Text>
                  {item.screen === 'Notes' && activeNotes.length > 0 && (
                    <Text style={styles.count}>{activeNotes.length}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {/* Folders */}
            {folders.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>FOLDERS</Text>
                {folders.map(f => {
                  const count = getNotesByFolder(f.id).length;
                  return (
                    <TouchableOpacity key={f.id} style={styles.navItem} onPress={() => { closeSidebar(); setTimeout(() => onNavigate('FolderNotes_' + f.id + '_' + f.name), 160); }} activeOpacity={0.7}>
                      <View style={[styles.dot, { backgroundColor: f.color }]} />
                      <Text style={styles.navLabel}>{f.name}</Text>
                      {count > 0 && <Text style={styles.count}>{count}</Text>}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* App */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>APP</Text>
              {appItems.map(item => (
                <TouchableOpacity key={item.label} style={styles.navItem} onPress={() => go(item.screen)} activeOpacity={0.7}>
                  <Ionicons name={item.icon as any} size={18} color={Colors.textSecondary} />
                  <Text style={styles.navLabel}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
            <Text style={styles.footerText}>Doxen · Free · Offline</Text>
          </View>
        </Animated.View>
      </View>
    </SidebarContext.Provider>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    position: 'absolute', left: 0, top: 0, bottom: 0,
    backgroundColor: Colors.sidebar, zIndex: 20,
    borderRightWidth: 1, borderRightColor: Colors.border,
    elevation: 20, shadowColor: '#000', shadowOffset: { width: 4, height: 0 }, shadowOpacity: 0.15, shadowRadius: 12,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  closeBtn: { width: 30, height: 30, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryMuted },
  section: { paddingHorizontal: Spacing.sm, paddingTop: Spacing.lg, paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  sectionTitle: { fontFamily: Typography.fontMedium, fontSize: 10, color: Colors.textMuted, letterSpacing: 0.8, marginLeft: Spacing.sm, marginBottom: Spacing.sm },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 10, paddingHorizontal: Spacing.sm, borderRadius: Radius.sm, marginBottom: 2 },
  navActive: { backgroundColor: Colors.primaryMuted },
  navLabel: { fontFamily: Typography.fontMedium, fontSize: 14, color: Colors.textSecondary, flex: 1 },
  navLabelActive: { color: Colors.textPrimary, fontFamily: Typography.fontSemiBold },
  count: { fontFamily: Typography.fontMedium, fontSize: 12, color: Colors.textMuted, backgroundColor: Colors.backgroundSecondary, borderRadius: Radius.full, paddingHorizontal: 7, paddingVertical: 2 },
  dot: { width: 9, height: 9, borderRadius: Radius.full },
  footer: { borderTopWidth: 1, borderTopColor: Colors.border, paddingHorizontal: Spacing.lg, paddingTop: 12, alignItems: 'center' },
  footerText: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textMuted },
});
