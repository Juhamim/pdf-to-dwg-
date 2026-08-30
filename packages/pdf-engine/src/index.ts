import type { PdfAnalysisResult, PdfPageAnalysis, PdfVectorCommand, PdfPathData, PdfTextData, PdfImageData } from '@vectorcad/shared-types';

export interface PdfParseResult {
  analysis: PdfAnalysisResult;
  pages: ParsedPdfPage[];
}

export interface ParsedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  paths: PdfPathData[];
  texts: PdfTextData[];
  images: PdfImageData[];
  viewportScale: number;
}

const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379';

async function loadPdfJs(): Promise<typeof globalThis.pdfjsLib> {
  if (typeof globalThis !== 'undefined' && (globalThis as Record<string, unknown>).pdfjsLib) {
    return (globalThis as Record<string, unknown>).pdfjsLib as typeof globalThis.pdfjsLib;
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${PDFJS_CDN}/pdf.min.mjs`;
    script.type = 'module';
    script.onload = async () => {
      try {
        const pdfjsLib = await import(/* @vite-ignore */ `${PDFJS_CDN}/pdf.min.mjs`);
        pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN}/pdf.worker.min.mjs`;
        resolve(pdfjsLib);
      } catch (e) {
        reject(e);
      }
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export async function analyzePdfFile(file: File): Promise<PdfParseResult> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pages: ParsedPdfPage[] = [];
  const pageAnalyses: PdfPageAnalysis[] = [];
  let totalVectorCount = 0;
  let totalRasterCount = 0;
  let totalTextCount = 0;

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.0 });
    const ops = await page.getOperatorList();

    let vectorOps = 0;
    let rasterOps = 0;

    const paths: PdfPathData[] = [];
    const texts: PdfTextData[] = [];
    const images: PdfImageData[] = [];

    let currentPath: PdfVectorCommand[] = [];
    let currentStroke: string | undefined;
    let currentFill: string | undefined;
    let currentLineWidth: number | undefined;

    for (let j = 0; j < ops.fnArray.length; j++) {
      const fn = ops.fnArray[j];
      const args = ops.argsArray[j];

      switch (fn) {
        case 1: // moveTo
          currentPath.push({ operation: 'moveTo', points: [args[0], args[1]] });
          vectorOps++;
          break;
        case 2: // lineTo
          currentPath.push({ operation: 'lineTo', points: [args[0], args[1]] });
          vectorOps++;
          break;
        case 3: // curveTo (bezier)
          currentPath.push({ operation: 'curveTo', points: [args[0], args[1], args[2], args[3], args[4], args[5]] });
          vectorOps++;
          break;
        case 4: // rectangle
          currentPath.push({ operation: 'rectangle', points: [args[0], args[1], args[2], args[3]] });
          vectorOps++;
          break;
        case 5: // closePath
          currentPath.push({ operation: 'closePath', points: [] });
          vectorOps++;
          break;
        case 10: // stroke
          if (currentPath.length > 0) {
            paths.push({
              commands: [...currentPath],
              strokeColor: currentStroke,
              fillColor: currentFill,
              lineWidth: currentLineWidth,
            });
          }
          currentPath = [];
          break;
        case 11: // fill
        case 12: // eoFill
          if (currentPath.length > 0) {
            paths.push({
              commands: [...currentPath],
              strokeColor: currentStroke,
              fillColor: currentFill,
              lineWidth: currentLineWidth,
            });
          }
          currentPath = [];
          break;
        case 13: // fillStroke
          if (currentPath.length > 0) {
            paths.push({
              commands: [...currentPath],
              strokeColor: currentStroke,
              fillColor: currentFill,
              lineWidth: currentLineWidth,
            });
          }
          currentPath = [];
          break;
        case 14: // eoFillStroke
          if (currentPath.length > 0) {
            paths.push({
              commands: [...currentPath],
              strokeColor: currentStroke,
              fillColor: currentFill,
              lineWidth: currentLineWidth,
            });
          }
          currentPath = [];
          break;
        case 15: // closeStroke
          currentPath.push({ operation: 'closePath', points: [] });
          if (currentPath.length > 0) {
            paths.push({
              commands: [...currentPath],
              strokeColor: currentStroke,
              lineWidth: currentLineWidth,
            });
          }
          currentPath = [];
          break;
        case 16: // closeFillStroke
        case 17: // closeEOFillStroke
          currentPath.push({ operation: 'closePath', points: [] });
          if (currentPath.length > 0) {
            paths.push({
              commands: [...currentPath],
              strokeColor: currentStroke,
              fillColor: currentFill,
              lineWidth: currentLineWidth,
            });
          }
          currentPath = [];
          break;
        case 20: // setStrokeRGBColor
          if (args.length >= 3) {
            currentStroke = `rgb(${args[0]},${args[1]},${args[2]})`;
          }
          break;
        case 21: // setFillRGBColor
          if (args.length >= 3) {
            currentFill = `rgb(${args[0]},${args[1]},${args[2]})`;
          }
          break;
        case 22: // setStrokeCMYK
          break;
        case 23: // setFillCMYK
          break;
        case 40: // beginText
          break;
        case 41: // moveText
          break;
        case 42: // setShowText
          if (args && args[0]) {
            let text = '';
            for (const glyph of args[0]) {
              text += glyph.unicode || '';
            }
            if (text.trim()) {
              texts.push({
                text: text.trim(),
                x: 0, y: 0,
                width: 0, height: 0,
                fontSize: 12,
                fontFamily: 'Arial',
                rotation: 0,
              });
              totalTextCount++;
            }
          }
          break;
        case 43: // setFont
          break;
        case 44: // setTextMatrix
          if (args && args.length >= 6) {
            const lastText = texts[texts.length - 1];
            if (lastText) {
              lastText.x = args[4];
              lastText.y = args[5];
              lastText.width = Math.sqrt(args[0] * args[0] + args[1] * args[1]) * (lastText.text.length * 0.6);
              lastText.height = Math.sqrt(args[2] * args[2] + args[3] * args[3]);
              lastText.rotation = Math.atan2(args[1], args[0]);
            }
          }
          break;
        case 45: // showText
          if (args && args[0]) {
            let text = '';
            for (const glyph of args[0]) {
              text += glyph.unicode || '';
            }
            if (text.trim()) {
              texts.push({
                text: text.trim(),
                x: 0, y: 0,
                width: 0, height: 0,
                fontSize: 12,
                fontFamily: 'Arial',
                rotation: 0,
              });
              totalTextCount++;
            }
          }
          break;
        case 91: // paintJpegXObject
        case 92: // paintImageXObject
        case 93: // paintMaskXObject
          rasterOps++;
          break;
      }
    }

    if (currentPath.length > 0) {
      paths.push({
        commands: currentPath,
        strokeColor: currentStroke,
        fillColor: currentFill,
        lineWidth: currentLineWidth,
      });
    }

    const totalOps = vectorOps + rasterOps;
    const vectorPercentage = totalOps > 0 ? (vectorOps / totalOps) * 100 : 0;
    const rasterPercentage = totalOps > 0 ? (rasterOps / totalOps) * 100 : 0;

    totalVectorCount += vectorOps;
    totalRasterCount += rasterOps;

    const analysis: PdfPageAnalysis = {
      pageNumber: i,
      width: viewport.width,
      height: viewport.height,
      vectorPercentage: Math.round(vectorPercentage),
      rasterPercentage: Math.round(rasterPercentage),
      textObjectCount: texts.length,
      potentialDimensionCount: 0,
      drawingRegions: [],
      hasVectorContent: vectorOps > 0,
      hasRasterContent: rasterOps > 0,
      hasTextContent: texts.length > 0,
    };

    pageAnalyses.push(analysis);
    pages.push({
      pageNumber: i,
      width: viewport.width,
      height: viewport.height,
      paths,
      texts,
      images,
      viewportScale: 1.0,
    });
  }

  const totalOps = totalVectorCount + totalRasterCount;

  return {
    analysis: {
      fileName: '',
      fileSize: 0,
      pageCount: pdf.numPages,
      metadata: {},
      pages: pageAnalyses,
      overallVectorPercentage: totalOps > 0 ? Math.round((totalVectorCount / totalOps) * 100) : 0,
      overallRasterPercentage: totalOps > 0 ? Math.round((totalRasterCount / totalOps) * 100) : 0,
    },
    pages,
  };
}
