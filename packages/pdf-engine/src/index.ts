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

import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export async function analyzePdfFile(file: File): Promise<PdfParseResult> {
  const arrayBuffer = await file.arrayBuffer();

  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer, isEvalSupported: false }).promise;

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

    const { OPS } = pdfjsLib;
    let matrix = [1, 0, 0, 1, 0, 0];
    const stack: number[][] = [];
    for (let j = 0; j < ops.fnArray.length; j++) {
      const op = ops.fnArray[j];
      const args = ops.argsArray[j];
      if (op === OPS.save) stack.push([...matrix]);
      if (op === OPS.restore) matrix = stack.pop() ?? matrix;
      if (op === OPS.transform) matrix = pdfjsLib.Util.transform(matrix, args);
      if (op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject || op === OPS.paintImageMaskXObject) rasterOps++;
      if (op !== OPS.constructPath) continue;
      let index = 0;
      const commands: PdfVectorCommand[] = [];
      const point = (x: number, y: number) => pdfjsLib.Util.applyTransform([x,y], matrix);
      let last = [0,0];
      for (const verb of args[0]) {
        const coords = args[1];
        if (verb === OPS.rectangle) {
          const [x,y,w,h] = coords.slice(index,index+4);
          const corners = [point(x,y),point(x+w,y),point(x+w,y+h),point(x,y+h)];
          corners.forEach((points,k)=>commands.push({operation:k ? 'lineTo':'moveTo',points}));
          commands.push({operation:'closePath',points:[]});
          index += 4;
        } else if (verb === OPS.moveTo || verb === OPS.lineTo) {
          last = point(coords[index++],coords[index++]);
          commands.push({operation:verb === OPS.moveTo ? 'moveTo':'lineTo',points:last});
        } else if (verb === OPS.closePath) {
          commands.push({operation:'closePath',points:[]});
        } else if (verb === OPS.curveTo || verb === OPS.curveTo2 || verb === OPS.curveTo3) {
          const a = verb === OPS.curveTo2 ? last : point(coords[index++],coords[index++]);
          const b = point(coords[index++],coords[index++]);
          last = verb === OPS.curveTo3 ? b : point(coords[index++],coords[index++]);
          commands.push({operation:'curveTo',points:[...a,...b,...last]});
        }
      }
      paths.push({commands});
      vectorOps += commands.length;
    }
    const content = await page.getTextContent();
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const [a,b,,,x,y] = item.transform;
      texts.push({text:item.str,x,y,width:item.width,height:item.height,fontSize:item.height,
        fontFamily:item.fontName,rotation:Math.atan2(b,a)});
    }
    totalTextCount += texts.length;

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
