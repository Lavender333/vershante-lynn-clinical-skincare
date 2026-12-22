import { useEffect, useState } from 'react';
import type { AssessmentData, AssessmentPhotoSide } from '../types';
import { loadAssessmentPhoto, PHOTO_SIDES } from '../lib/assessmentPhotos';

const labels: Record<AssessmentPhotoSide, string> = { front: 'Front', left: 'Left profile', right: 'Right profile' };

export default function AssessmentPhotoGallery({ assessmentId, photos }: {
  assessmentId: string;
  photos: NonNullable<AssessmentData['photos']>;
}) {
  const [urls, setUrls] = useState<Partial<Record<AssessmentPhotoSide, string>>>({});
  const [failed, setFailed] = useState<AssessmentPhotoSide[]>([]);
  useEffect(() => {
    let active = true;
    const objectUrls: string[] = [];
    setUrls({});
    setFailed([]);
    for (const side of PHOTO_SIDES) {
      const photo = photos[side];
      if (!photo) continue;
      loadAssessmentPhoto(assessmentId, side, photo).then(blob => {
        if (!active) return;
        const url = URL.createObjectURL(blob);
        objectUrls.push(url);
        setUrls(previous => ({ ...previous, [side]: url }));
      }).catch(() => {
        if (active) setFailed(previous => [...previous, side]);
      });
    }
    return () => {
      active = false;
      objectUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [assessmentId, photos]);
  if (!PHOTO_SIDES.some(side => photos[side])) return null;
  return (
    <section className="mb-8 space-y-3">
      <h3 className="text-lg font-serif italic text-brand-slate">Assessment Photos</h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {PHOTO_SIDES.filter(side => photos[side]).map(side => (
          <figure key={side} className="min-w-0 rounded-xl border border-brand-sand p-2">
            {urls[side] ? (
              <a href={urls[side]} target="_blank" rel="noopener noreferrer">
                <img src={urls[side]} alt={labels[side] + ' assessment photo'} className="w-full aspect-square object-contain rounded-lg" />
              </a>
            ) : (
              <div role="status" className="aspect-square flex items-center justify-center text-center text-xs text-brand-moss">{failed.includes(side) ? 'Photo unavailable' : 'Loading photo…'}</div>
            )}
            <figcaption className="text-xs text-brand-moss mt-2">{labels[side]}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
