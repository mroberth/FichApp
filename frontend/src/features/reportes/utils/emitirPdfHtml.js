import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export function escaparHtmlPdf(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function emitirPdfHtml(html, dialogTitle = 'Compartir reporte PDF') {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return { modo: 'web' };
  }

  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  const disponible = await Sharing.isAvailableAsync();
  if (disponible) {
    try {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle,
        UTI: 'com.adobe.pdf',
      });
      return { modo: 'archivo', uri, compartido: true };
    } catch (err) {
      const mensaje = String(err?.message || '').toLowerCase();
      if (mensaje.includes('not allowed to read')) {
        await Print.printAsync({ html });
        return { modo: 'impresion', uri, compartido: false };
      }
      throw err;
    }
  }

  await Print.printAsync({ html });
  return { modo: 'impresion', uri, compartido: false };
}
