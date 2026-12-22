import { Bytes, doc, getDoc, writeBatch } from 'firebase/firestore';
import { getBlob, getStorage, ref } from 'firebase/storage';
import { db } from './firebase';
import type { AssessmentPhoto, AssessmentPhotoSide } from '../types';

export const PHOTO_SIDES: AssessmentPhotoSide[] = ['front', 'left', 'right'];
export const MAX_COMPRESSED_PHOTO_BYTES = 240 * 1024;

export interface PreparedAssessmentPhoto {
  name: string;
  image: Bytes;
}
export type PreparedAssessmentPhotos = Partial<Record<AssessmentPhotoSide, PreparedAssessmentPhoto>>;

export async function prepareAssessmentPhoto(file: File): Promise<PreparedAssessmentPhoto> {
  const sourceUrl = URL.createObjectURL(file);
  let bitmap: ImageBitmap | undefined;
  try {
    let source: CanvasImageSource;
    let width: number;
    let height: number;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
    } catch {
      const image = new Image();
      image.src = sourceUrl;
      try {
        await image.decode();
      } catch {
        throw new Error('This browser cannot open that photo. Please export it as a JPG, PNG, or WebP and try again.');
      }
      source = image;
      width = image.naturalWidth;
      height = image.naturalHeight;
    }
    if (!width || !height) throw new Error('This photo could not be opened. Choose another image.');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Photo processing is not available in this browser.');
    for (const maxDimension of [1600, 1400, 1200, 1000, 800]) {
      const scale = Math.min(1, maxDimension / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.9, 0.82, 0.74, 0.65]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob && blob.type === 'image/jpeg' && blob.size > 0 && blob.size <= MAX_COMPRESSED_PHOTO_BYTES) {
          return { name: file.name, image: Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer())) };
        }
      }
    }
    throw new Error('This image is too large to optimize. Please choose a smaller photo.');
  } finally {
    bitmap?.close();
    URL.revokeObjectURL(sourceUrl);
  }
}

export async function loadAssessmentPhoto(assessmentId: string, side: AssessmentPhotoSide, photo: AssessmentPhoto): Promise<Blob> {
  if ('firestore' in photo && photo.firestore) {
    const snapshot = await getDoc(doc(db, 'assessments', assessmentId, 'photos', side));
    const image = snapshot.data()?.image;
    if (!(image instanceof Bytes)) throw new Error('Photo unavailable.');
    const bytes = image.toUint8Array();
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    return new Blob([buffer], { type: 'image/jpeg' });
  }
  if ('storagePath' in photo && photo.storagePath) {
    return getBlob(ref(getStorage(), photo.storagePath));
  }
  throw new Error('Photo unavailable.');
}

export async function deleteAssessmentWithPhotos(assessmentId: string) {
  const batch = writeBatch(db);
  for (const side of PHOTO_SIDES) batch.delete(doc(db, 'assessments', assessmentId, 'photos', side));
  batch.delete(doc(db, 'assessments', assessmentId));
  await batch.commit();
}
