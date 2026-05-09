export interface Note {
  id: string;
  title: string;
  content: string;
  color: string;
  folderId?: string;
  tags: string[];
  isPinned: boolean;
  isLocked: boolean;
  status: 'active' | 'archived' | 'trash';
  wordCount: number;
  charCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface NoteFolder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  fontSize: 14 | 16 | 18;
  autoSave: boolean;
  showWordCount: boolean;
  hapticFeedback: boolean;
}

export type RootStackParamList = {
  Splash: undefined;
  Main: undefined;
  NoteEditor: { noteId?: string; folderId?: string };
  FolderNotes: { folderId: string; folderName: string };
  PdfViewer: { uri: string; name: string };
  Settings: undefined;
  PrivacyPolicy: undefined;
  About: undefined;
};
