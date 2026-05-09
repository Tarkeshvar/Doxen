import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../constants/theme';
import DoxenLogo from '../components/DoxenLogo';

export default function AboutScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>About</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {/* Hero */}
        <View style={styles.hero}>
          <DoxenLogo size={72} />
          <Text style={styles.appName}>Doxen</Text>
          <Text style={styles.version}>Version 1.0.0</Text>
          <Text style={styles.tagline}>Your offline document suite</Text>
        </View>

        {/* Pillars */}
        <View style={styles.pillars}>
          {[
            { icon: 'wifi-outline', title: '100% Offline', desc: 'No internet required, ever' },
            { icon: 'shield-checkmark-outline', title: 'Private', desc: 'Your data never leaves your device' },
            { icon: 'ban-outline', title: 'Zero Ads', desc: 'Free, clean, distraction-free' },
          ].map(p => (
            <View key={p.title} style={styles.pillar}>
              <Ionicons name={p.icon as any} size={24} color={Colors.primary} />
              <Text style={styles.pillarTitle}>{p.title}</Text>
              <Text style={styles.pillarDesc}>{p.desc}</Text>
            </View>
          ))}
        </View>

        {/* What's inside */}
        <Text style={styles.sectionTitle}>WHAT'S INSIDE</Text>
        <View style={styles.card}>
          {[
            { icon: 'document-text-outline', label: 'Rich Notes', desc: 'Write, format, color-code, export' },
            { icon: 'layers-outline', label: 'PDF Tools', desc: 'Merge, split, rotate, watermark and more' },
            { icon: 'folder-open-outline', label: 'Folders', desc: 'Organize notes into folders' },
            { icon: 'share-outline', label: 'Export', desc: 'Share as PDF, TXT, HTML or Markdown' },
          ].map((f, i, arr) => (
            <View key={f.label}>
              <View style={styles.featureRow}>
                <Ionicons name={f.icon as any} size={20} color={Colors.textSecondary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureLabel}>{f.label}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </View>
              {i < arr.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>

        {/* Contact */}
        <Text style={styles.sectionTitle}>CONTACT</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.linkRow} onPress={() => Linking.openURL('mailto:infinityxmani@gmail.com')}>
            <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.featureLabel}>Email Support</Text>
              <Text style={styles.featureDesc}>infinityxmani@gmail.com</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.linkRow} onPress={() => Linking.openURL('market://details?id=com.tarkeshvar.doxen')}>
            <Ionicons name="star-outline" size={20} color={Colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.featureLabel}>Rate Doxen</Text>
              <Text style={styles.featureDesc}>Enjoying the app? Leave a review</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Made with ♥ · Free forever · No data collected</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.full },
  title: { fontFamily: Typography.fontBold, fontSize: 19, color: Colors.textPrimary },
  hero: { alignItems: 'center', paddingTop: 36, paddingBottom: 28 },
  appName: { fontFamily: Typography.fontBold, fontSize: 32, color: Colors.textPrimary, marginTop: 12, letterSpacing: -0.5 },
  version: { fontFamily: Typography.fontRegular, fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  tagline: { fontFamily: Typography.fontRegular, fontSize: 15, color: Colors.textSecondary, marginTop: 6 },
  pillars: { flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: Spacing.md, marginBottom: Spacing.xl },
  pillar: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, gap: 6 },
  pillarTitle: { fontFamily: Typography.fontSemiBold, fontSize: 12, color: Colors.textPrimary, textAlign: 'center' },
  pillarDesc: { fontFamily: Typography.fontRegular, fontSize: 11, color: Colors.textSecondary, textAlign: 'center' },
  sectionTitle: { fontFamily: Typography.fontMedium, fontSize: 11, color: Colors.textMuted, letterSpacing: 0.8, marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, marginTop: Spacing.lg },
  card: { marginHorizontal: Spacing.lg, backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  featureLabel: { fontFamily: Typography.fontMedium, fontSize: 14, color: Colors.textPrimary },
  featureDesc: { fontFamily: Typography.fontRegular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginHorizontal: Spacing.lg },
  footer: { fontFamily: Typography.fontRegular, fontSize: 13, color: Colors.textMuted, textAlign: 'center', marginTop: 28 },
});
