import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Note, NoteFolder, AppSettings } from '../types';

const NOTES_KEY = '@doxen_notes_v2';
const FOLDERS_KEY = '@doxen_folders_v2';
const SETTINGS_KEY = '@doxen_settings_v2';

export const defaultSettings: AppSettings = {
  theme: 'light',
  fontSize: 16,
  autoSave: true,
  showWordCount: true,
  hapticFeedback: true,
};

interface AppContextType {
  notes: Note[];
  folders: NoteFolder[];
  settings: AppSettings;
  isLoading: boolean;
  createNote: (partial: Partial<Note>) => Promise<Note>;
  updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  trashNote: (id: string) => Promise<void>;
  archiveNote: (id: string) => Promise<void>;
  restoreNote: (id: string) => Promise<void>;
  pinNote: (id: string) => Promise<void>;
  createFolder: (name: string, color: string) => Promise<NoteFolder>;
  updateFolder: (id: string, name: string, color: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  clearAllData: () => Promise<void>;
  getActiveNotes: () => Note[];
  getArchivedNotes: () => Note[];
  getTrashedNotes: () => Note[];
  getPinnedNotes: () => Note[];
  getNotesByFolder: (folderId: string) => Note[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<NoteFolder[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [n, f, s] = await Promise.all([
        AsyncStorage.getItem(NOTES_KEY),
        AsyncStorage.getItem(FOLDERS_KEY),
        AsyncStorage.getItem(SETTINGS_KEY),
      ]);
      if (n) setNotes(JSON.parse(n));
      if (f) setFolders(JSON.parse(f));
      if (s) setSettings({ ...defaultSettings, ...JSON.parse(s) });
    } catch (e) { console.error('Load error', e); }
    finally { setIsLoading(false); }
  };

  const saveNotes = useCallback(async (list: Note[]) => {
    setNotes(list);
    await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(list));
  }, []);

  const saveFolders = useCallback(async (list: NoteFolder[]) => {
    setFolders(list);
    await AsyncStorage.setItem(FOLDERS_KEY, JSON.stringify(list));
  }, []);

  const createNote = useCallback(async (partial: Partial<Note>): Promise<Note> => {
    const { default: uuid } = await import('react-native-uuid');
    const now = Date.now();
    const note: Note = {
      id: uuid.v4() as string,
      title: '', content: '', color: '#FFFFFF',
      tags: [], isPinned: false, isLocked: false,
      status: 'active', wordCount: 0, charCount: 0,
      createdAt: now, updatedAt: now, ...partial,
    };
    await saveNotes([note, ...notes]);
    return note;
  }, [notes, saveNotes]);

  const updateNote = useCallback(async (id: string, updates: Partial<Note>) => {
    const updated = notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n);
    await saveNotes(updated);
  }, [notes, saveNotes]);

  const deleteNote = useCallback(async (id: string) => {
    await saveNotes(notes.filter(n => n.id !== id));
  }, [notes, saveNotes]);

  const trashNote = useCallback(async (id: string) => updateNote(id, { status: 'trash', isPinned: false }), [updateNote]);
  const archiveNote = useCallback(async (id: string) => updateNote(id, { status: 'archived' }), [updateNote]);
  const restoreNote = useCallback(async (id: string) => updateNote(id, { status: 'active' }), [updateNote]);
  const pinNote = useCallback(async (id: string) => {
    const note = notes.find(n => n.id === id);
    if (note) await updateNote(id, { isPinned: !note.isPinned });
  }, [notes, updateNote]);

  const createFolder = useCallback(async (name: string, color: string): Promise<NoteFolder> => {
    const { default: uuid } = await import('react-native-uuid');
    const folder: NoteFolder = { id: uuid.v4() as string, name, color, createdAt: Date.now() };
    await saveFolders([...folders, folder]);
    return folder;
  }, [folders, saveFolders]);

  const updateFolder = useCallback(async (id: string, name: string, color: string) => {
    await saveFolders(folders.map(f => f.id === id ? { ...f, name, color } : f));
  }, [folders, saveFolders]);

  const deleteFolder = useCallback(async (id: string) => {
    await saveFolders(folders.filter(f => f.id !== id));
    // Move folder notes back to unfiled
    const updated = notes.map(n => n.folderId === id ? { ...n, folderId: undefined } : n);
    await saveNotes(updated);
  }, [folders, notes, saveFolders, saveNotes]);

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    const s = { ...settings, ...updates };
    setSettings(s);
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  }, [settings]);

  const clearAllData = useCallback(async () => {
    await Promise.all([
      AsyncStorage.removeItem(NOTES_KEY),
      AsyncStorage.removeItem(FOLDERS_KEY),
    ]);
    setNotes([]);
    setFolders([]);
  }, []);

  const getActiveNotes = useCallback(() => notes.filter(n => n.status === 'active'), [notes]);
  const getArchivedNotes = useCallback(() => notes.filter(n => n.status === 'archived'), [notes]);
  const getTrashedNotes = useCallback(() => notes.filter(n => n.status === 'trash'), [notes]);
  const getPinnedNotes = useCallback(() => notes.filter(n => n.isPinned && n.status === 'active'), [notes]);
  const getNotesByFolder = useCallback((folderId: string) =>
    notes.filter(n => n.folderId === folderId && n.status === 'active'), [notes]);

  return (
    <AppContext.Provider value={{
      notes, folders, settings, isLoading,
      createNote, updateNote, deleteNote, trashNote, archiveNote, restoreNote, pinNote,
      createFolder, updateFolder, deleteFolder, updateSettings, clearAllData,
      getActiveNotes, getArchivedNotes, getTrashedNotes, getPinnedNotes, getNotesByFolder,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
