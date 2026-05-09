import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Colors, Typography, Spacing, Radius } from "../constants/theme";

export default function PdfViewerScreen({
  navigation,
  route,
}: {
  navigation: any;
  route: any;
}) {
  const insets = useSafeAreaInsets();
  const { uri, name } = route.params as { uri: string; name: string };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pdfHtml, setPdfHtml] = useState<string | null>(null);

  useEffect(() => {
    buildHtml();
  }, []);

  const buildHtml = async () => {
    try {
      // Read the PDF as base64 then inject into a data URL the WebView can render
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Use PDF.js from CDN to render the base64 PDF in WebView
      const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes"/>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <style>
    *{margin:0;padding:0;box-sizing:border-box;}
    body{background:#404040;font-family:sans-serif;}
    #toolbar{
      position:sticky;top:0;z-index:10;
      background:#323232;color:#fff;
      display:flex;align-items:center;justify-content:space-between;
      padding:8px 14px;font-size:13px;
    }
    #pages{padding:12px;display:flex;flex-direction:column;gap:10px;align-items:center;}
    canvas{max-width:100%;box-shadow:0 2px 8px rgba(0,0,0,0.5);background:#fff;display:block;}
    #loading{color:#ccc;text-align:center;padding:60px 20px;font-size:15px;}
    #error{color:#ff6b6b;text-align:center;padding:60px 20px;font-size:15px;}
  </style>
</head>
<body>
  <div id="toolbar">
    <span id="pageInfo">Loading…</span>
    <span id="fileName" style="opacity:0.6;font-size:11px;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${name}</span>
  </div>
  <div id="pages"><div id="loading">Rendering PDF…</div></div>

  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const base64 = "${base64}";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const container = document.getElementById('pages');
    const pageInfo = document.getElementById('pageInfo');

    pdfjsLib.getDocument({ data: bytes }).promise.then(function(pdf) {
      container.innerHTML = '';
      const total = pdf.numPages;
      pageInfo.textContent = total + ' page' + (total !== 1 ? 's' : '');

      const devicePixelRatio = window.devicePixelRatio || 1;
      const viewportWidth = window.innerWidth - 24;

      for (let pageNum = 1; pageNum <= total; pageNum++) {
        pdf.getPage(pageNum).then(function(page) {
          const unscaled = page.getViewport({ scale: 1 });
          const scale = (viewportWidth / unscaled.width) * devicePixelRatio;
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = (viewport.width / devicePixelRatio) + 'px';
          canvas.style.height = (viewport.height / devicePixelRatio) + 'px';

          const ctx = canvas.getContext('2d');
          page.render({ canvasContext: ctx, viewport }).promise.then(function() {
            // Insert in correct page order
            const existing = container.querySelectorAll('canvas');
            let inserted = false;
            for (let i = 0; i < existing.length; i++) {
              if (parseInt(existing[i].dataset.page) > pageNum) {
                container.insertBefore(canvas, existing[i]);
                inserted = true;
                break;
              }
            }
            if (!inserted) container.appendChild(canvas);
          });
          canvas.dataset.page = String(pageNum);
        });
      }
    }).catch(function(err) {
      container.innerHTML = '<div id="error">Could not render PDF.<br/>' + err.message + '</div>';
    });
  </script>
</body>
</html>`;
      setPdfHtml(html);
    } catch (e) {
      console.error("PDF load error", e);
      setError(true);
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {name}
        </Text>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={async () => {
            try {
              await Sharing.shareAsync(uri);
            } catch (e) {
              Alert.alert("Error", String(e));
            }
          }}
        >
          <Ionicons name="share-outline" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons
            name="document-text-outline"
            size={56}
            color={Colors.textMuted}
          />
          <Text style={styles.errorTitle}>Cannot Preview</Text>
          <Text style={styles.errorDesc}>
            Could not load this PDF. Use Share to open it in an external viewer.
          </Text>
          <TouchableOpacity
            style={styles.openBtn}
            onPress={() => Sharing.shareAsync(uri)}
          >
            <Ionicons name="share-outline" size={18} color="#FFF" />
            <Text style={styles.openBtnText}>Open with…</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {(loading || !pdfHtml) && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Loading PDF…</Text>
            </View>
          )}
          {pdfHtml && (
            <WebView
              source={{ html: pdfHtml, baseUrl: "" }}
              style={[{ flex: 1 }, loading && { opacity: 0 }]}
              onLoadEnd={() => setLoading(false)}
              onError={() => {
                setLoading(false);
                setError(true);
              }}
              javaScriptEnabled
              domStorageEnabled
              allowFileAccess
              allowUniversalAccessFromFileURLs
              mixedContentMode="always"
              originWhitelist={["*"]}
              scrollEnabled
              showsVerticalScrollIndicator
            />
          )}
        </View>
      )}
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
    flex: 1,
    fontFamily: Typography.fontSemiBold,
    fontSize: 15,
    color: Colors.textPrimary,
    textAlign: "center",
    marginHorizontal: 8,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    zIndex: 10,
  },
  loadingText: {
    fontFamily: Typography.fontMedium,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  errorBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  errorTitle: {
    fontFamily: Typography.fontSemiBold,
    fontSize: 18,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
  },
  errorDesc: {
    fontFamily: Typography.fontRegular,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 22,
  },
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: Spacing.xl,
  },
  openBtnText: {
    fontFamily: Typography.fontSemiBold,
    fontSize: 15,
    color: "#FFF",
  },
});
