import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../constants/theme';

const sections = [
  { icon: 'shield-checkmark-outline', title: 'No Data Collection', body: 'Doxen does not collect, store, or transmit any personal data. Your notes, files, and documents never leave your device.' },
  { icon: 'phone-portrait-outline', title: '100% Local Storage', body: 'All data is stored exclusively on your device. There are no servers, no cloud sync, and no accounts required.' },
  { icon: 'key-outline', title: 'Permissions', body: 'Storage: to read/write files you select.\nGallery: only when you use "Images to PDF".\nNo other permissions are used.' },
  { icon: 'eye-off-outline', title: 'No Trackers or Analytics', body: 'Doxen contains no analytics SDKs, crash reporters, ad networks, or any third-party data services.' },
  { icon: 'ban-outline', title: 'No Advertisements', body: 'Doxen is completely free and ad-free. We do not display ads or use your data for any advertising.' },
  { icon: 'mail-outline', title: 'Contact', body: 'Questions? Email us at infinityxmani@gmail.com' },
];

export default function PrivacyPolicyScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
        <View style={styles.iconBtn} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing.lg, paddingBottom: insets.bottom + 32 }}>
        <Text style={styles.intro}>Last updated: January 2025. Doxen is built with privacy as a first principle.</Text>
        {sections.map(s => (
          <View key={s.title} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.iconWrap}><Ionicons name={s.icon as any} size={18} color={Colors.primary} /></View>
              <Text style={styles.cardTitle}>{s.title}</Text>
            </View>
            {s.title === 'Contact' ? (
              <TouchableOpacity onPress={() => Linking.openURL('mailto:infinityxmani@gmail.com')}>
                <Text style={styles.cardBody}>{s.body}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.cardBody}>{s.body}</Text>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.full },
  title: { fontFamily: Typography.fontBold, fontSize: 19, color: Colors.textPrimary },
  intro: { fontFamily: Typography.fontRegular, fontSize: 14, color: Colors.textSecondary, lineHeight: 22, marginBottom: Spacing.xl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.lg, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  iconWrap: { width: 34, height: 34, borderRadius: Radius.sm, backgroundColor: Colors.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: Typography.fontSemiBold, fontSize: 15, color: Colors.textPrimary, flex: 1 },
  cardBody: { fontFamily: Typography.fontRegular, fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },
});
