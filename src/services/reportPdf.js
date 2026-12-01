import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { buildReportHtml } from './reportHtml';

export async function exportReport(tipo, data) {
  const { base64 } = await Print.printToFileAsync({
    html: buildReportHtml(tipo, data),
    width: 595,
    height: 842,
    base64: true,
  });

  if (!base64) {
    throw new Error('No se pudo generar el contenido del PDF.');
  }

  const nombre = `SmartGym_${tipo}_${Date.now()}.pdf`;

  const archivo = new File(Paths.cache, nombre);

  archivo.create();

  await archivo.write(base64, {
    encoding: 'base64',
  });

  if (!archivo.exists || !archivo.size) {
    throw new Error('No se pudo guardar el archivo PDF.');
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('El dispositivo no permite compartir archivos.');
  }

  await Sharing.shareAsync(archivo.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: 'Compartir reporte SmartGym',
  });

  return archivo.uri;
}
