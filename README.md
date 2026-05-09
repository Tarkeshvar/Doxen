# Doxen — Offline Document Suite for Android

## Quick Start

### Prerequisites
- Node.js 18+ (https://nodejs.org)
- Expo Go app on your Android phone (from Play Store)
  OR Android Studio with emulator

### Steps

1. **Extract** this ZIP to a folder

2. **Install dependencies**
   ```
   cd Doxen
   npm install
   ```

3. **Start the app**
   ```
   npx expo start
   ```

4. **Run on device**
   - Scan the QR code with **Expo Go** app on your phone
   - Or press `a` to open in Android emulator

### Build APK (for production)
```
npx eas build --platform android --profile preview
```

---

## Project Structure

```
Doxen/
├── App.tsx                    Main app entry
├── src/
│   ├── components/
│   │   ├── DoxenLogo.tsx      Logo SVG component
│   │   └── Sidebar.tsx        Animated sidebar + provider
│   ├── constants/
│   │   └── theme.ts           Colors, typography, spacing
│   ├── context/
│   │   └── AppContext.tsx     Global state (notes, folders, settings)
│   ├── navigation/
│   │   └── AppNavigator.tsx   Stack navigator + screen switcher
│   ├── screens/
│   │   ├── HomeScreen.tsx     Dashboard
│   │   ├── NotesScreen.tsx    Notes list with filter/search
│   │   ├── NoteEditorScreen.tsx  Full note editor
│   │   ├── PdfToolsScreen.tsx    14 PDF operations
│   │   ├── FileManagerScreen.tsx Exported files browser
│   │   ├── SettingsScreen.tsx    App preferences
│   │   ├── PrivacyPolicyScreen.tsx
│   │   └── AboutScreen.tsx
│   ├── services/
│   │   ├── pdfService.ts      16 PDF functions using pdf-lib
│   │   └── noteService.ts     Note export (TXT/PDF/HTML/MD)
│   └── types/
│       └── index.ts           TypeScript interfaces
└── assets/                    App icons
```

## Features
- Notes: Create, edit, color-code, pin, archive, trash, export (TXT/PDF/HTML/MD)
- PDF Tools: Merge, split, rotate, watermark, page numbers, header/footer, images→PDF, to ZIP, metadata removal
- File Manager: Browse, share, delete exported files
- All data stored locally — no internet, no accounts, no ads
