import { OdeConfig, SimulationResult } from './odeSolvers';

export function exportTableToCsv(result: SimulationResult, config: OdeConfig): void {
  if (!result.valid || result.rows.length === 0) return;

  const refHeader = result.hasClosedExact ? 'Exacta' : 'Ref_RK4_Fino';
  const headers = [
    'n',
    config.indepVar,
    'Euler',
    'RK2_PuntoMedio',
    'RK4',
    refHeader,
    'Error_Abs_Euler',
    'Error_Abs_RK2',
    'Error_Abs_RK4',
  ];

  const lines = [headers.join(',')];
  for (const r of result.rows) {
    lines.push(
      [
        r.n,
        r.x.toFixed(6),
        r.euler.toFixed(6),
        r.rk2.toFixed(6),
        r.rk4.toFixed(6),
        r.reference.toFixed(6),
        r.errEuler.toFixed(6),
        r.errRK2.toFixed(6),
        r.errRK4.toFixed(6),
      ].join(',')
    );
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `runge-kutta-${config.id}-h${config.h}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSvgToPng(
  svgElement: SVGSVGElement | null,
  filename: string,
  scale = 2
): void {
  if (!svgElement) return;

  const rect = svgElement.getBoundingClientRect();
  const width = Math.max(800, Math.round(rect.width));
  const height = Math.max(440, Math.round(rect.height));

  const cloned = svgElement.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(width));
  cloned.setAttribute('height', String(height));

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#080b0e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
