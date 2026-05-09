import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SidebarProvider } from '../components/Sidebar';
import { Colors } from '../constants/theme';
import { RootStackParamList } from '../types';

import SplashScreen from '../screens/SplashScreen';
import HomeScreen from '../screens/HomeScreen';
import NotesScreen from '../screens/NotesScreen';
import NoteEditorScreen from '../screens/NoteEditorScreen';
import FolderNotesScreen from '../screens/FolderNotesScreen';
import PdfToolsScreen from '../screens/PdfToolsScreen';
import PdfViewerScreen from '../screens/PdfViewerScreen';
import FileManagerScreen from '../screens/FileManagerScreen';
import SettingsScreen from '../screens/SettingsScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import AboutScreen from '../screens/AboutScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
export type ActiveScreen = 'Home' | 'Notes' | 'PdfTools' | 'FileManager';

function MainTabs({ navigation }: { navigation: any }) {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('Home');
  const [notesFilter, setNotesFilter] = useState<'all' | 'pinned' | 'archived' | 'trash'>('all');

  const handleSetActiveScreen = (screen: string, filter?: 'all' | 'pinned' | 'archived' | 'trash') => {
    if (filter) setNotesFilter(filter);
    else if (screen === 'Notes') setNotesFilter('all');
    setActiveScreen(screen as ActiveScreen);
  };

  const handleStackNavigate = (screen: string) => {
    if (screen.startsWith('FolderNotes_')) {
      const parts = screen.split('_');
      const folderId = parts[1];
      const folderName = parts.slice(2).join('_');
      navigation.navigate('FolderNotes', { folderId, folderName });
      return;
    }
    navigation.navigate(screen as any);
  };

  return (
    <SidebarProvider activeScreen={activeScreen} setActiveScreen={handleSetActiveScreen} onNavigate={handleStackNavigate}>
      <View style={styles.container}>
        {activeScreen === 'Home' && <HomeScreen navigation={navigation} setActiveScreen={handleSetActiveScreen} />}
        {activeScreen === 'Notes' && <NotesScreen navigation={navigation} initialFilter={notesFilter} />}
        {activeScreen === 'PdfTools' && <PdfToolsScreen navigation={navigation} />}
        {activeScreen === 'FileManager' && <FileManagerScreen navigation={navigation} />}
      </View>
    </SidebarProvider>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Main" component={MainTabs} options={{ animation: 'fade' }} />
        <Stack.Screen name="NoteEditor" component={NoteEditorScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="FolderNotes" component={FolderNotesScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="PdfViewer" component={PdfViewerScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="About" component={AboutScreen} options={{ animation: 'slide_from_right' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: Colors.background } });
