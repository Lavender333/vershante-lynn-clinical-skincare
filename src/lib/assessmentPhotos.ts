import { Bytes, deleteField, doc, getDoc, getDocFromServer, writeBatch } from 'firebase/firestore';
import { deleteObject, getBlob, getStorage, ref } from 'firebase/storage';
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

// Only photo documents and their side-specific metadata are removed. The assessment
// record, medical history, consultation and all other fields remain unchanged.
export async function deleteAssessmentPhotos(assessmentId: string, sides: AssessmentPhotoSide[]): Promise<void> {
  const assessmentRef = doc(db, 'assessments', assessmentId);
  const snapshot = await getDocFromServer(assessmentRef);
  if (!snapshot.exists()) throw new Error('This assessment no longer exists.');
  const assessment = snapshot.data();
  const photos = (assessment.photos || {}) as Partial<Record<AssessmentPhotoSide, AssessmentPhoto>>;
  const selected = PHOTO_SIDES.filter(side => sides.includes(side) && photos[side]);
  if (!selected.length) return;

  // Legacy Storage photos must actually be removed before their reference is cleared.
  // Validate ownership and the original path shape rather than deleting an arbitrary path.
  for (const side of selected) {
    const photo = photos[side]!;
    if ('storagePath' in photo) {
      const parts = photo.storagePath.split('/');
      if (parts.length !== 5 || parts[0] !== 'users' || parts[1] !== assessment.userId ||
          parts[2] !== 'assessments' || !parts[3] || !parts[4].startsWith(side + '.') ||
          !/^(jpg|jpeg|png|webp|heic|heif|avif)$/i.test(parts[4].slice(side.length + 1))) {
        throw new Error('This older photo has an invalid storage reference. Contact support.');
      }
      try {
        await deleteObject(ref(getStorage(), photo.storagePath));
      } catch (error) {
        if ((error as { code?: string })?.code !== 'storage/object-not-found') throw error;
      }
    }
  }

  const batch = writeBatch(db);
  const updates: Record<string, ReturnType<typeof deleteField>> = {};
  for (const side of selected) {
    batch.delete(doc(assessmentRef, 'photos', side));
    updates[`photos.${side}`] = deleteField();
  }
  batch.update(assessmentRef, updates);
  await batch.commit();
}

export async function deleteAssessmentWithPhotos(assessmentId: string) {
  const batch = writeBatch(db);
  for (const side of PHOTO_SIDES) batch.delete(doc(db, 'assessments', assessmentId, 'photos', side));
  batch.delete(doc(db, 'assessments', assessmentId));
  await batch.commit();
}
