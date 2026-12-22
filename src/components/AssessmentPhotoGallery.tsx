import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { AssessmentData, AssessmentPhotoSide } from '../types';
import { deleteAssessmentPhotos, loadAssessmentPhoto, PHOTO_SIDES } from '../lib/assessmentPhotos';

const labels: Record<AssessmentPhotoSide, string> = { front: 'Front', left: 'Left profile', right: 'Right profile' };

export default function AssessmentPhotoGallery({ assessmentId, photos, onDeleted }: {
  assessmentId: string;
  photos: NonNullable<AssessmentData['photos']>;
  onDeleted?: (sides: AssessmentPhotoSide[]) => void;
}) {
  const [urls, setUrls] = useState<Partial<Record<AssessmentPhotoSide, string>>>({});
  const [failed, setFailed] = useState<AssessmentPhotoSide[]>([]);
  const [deleting, setDeleting] = useState(false);
  const visibleSides = PHOTO_SIDES.filter(side => photos[side]);

  const removePhotos = async (sides: AssessmentPhotoSide[]) => {
    if (!onDeleted || deleting || !sides.length) return;
    const label = sides.length === 1 ? labels[sides[0]] + ' photo' : 'all ' + sides.length + ' assessment photos';
    if (!window.confirm('Permanently delete ' + label + '? The assessment answers and clinical notes will be kept. This cannot be undone.')) return;
    setDeleting(true);
    try {
      await deleteAssessmentPhotos(assessmentId, sides);
      onDeleted(sides);
      toast.success(sides.length === 1 ? 'Photo deleted' : 'All assessment photos deleted');
    } catch (error) {
      console.error('Assessment photo deletion failed:', error);
      toast.error('Unable to delete the selected photos. Please retry.');
    } finally {
      setDeleting(false);
    }
  };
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
  if (!visibleSides.length) return null;
  return (
    <section className="mb-8 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-serif italic text-brand-slate">Assessment Photos</h3>
        {onDeleted && (
          <button type="button" disabled={deleting} onClick={() => void removePhotos(visibleSides)}
            className="inline-flex items-center gap-2 rounded-full border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
            <Trash2 size={14} /> {deleting ? 'Deleting…' : 'Delete all photos'}
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {visibleSides.map(side => (
          <figure key={side} className="min-w-0 rounded-xl border border-brand-sand p-2">
            {urls[side] ? (
              <a href={urls[side]} target="_blank" rel="noopener noreferrer">
                <img src={urls[side]} alt={labels[side] + ' assessment photo'} className="w-full aspect-square object-contain rounded-lg" />
              </a>
            ) : (
              <div role="status" className="aspect-square flex items-center justify-center text-center text-xs text-brand-moss">{failed.includes(side) ? 'Photo unavailable' : 'Loading photo…'}</div>
            )}
            <figcaption className="flex items-center justify-between gap-2 mt-2">
              <span className="text-xs text-brand-moss">{labels[side]}</span>
              {onDeleted && (
                <button type="button" disabled={deleting} onClick={() => void removePhotos([side])}
                  aria-label={`Delete ${labels[side]} assessment photo`}
                  className="inline-flex items-center gap-1 p-2 text-xs text-red-700 hover:bg-red-50 rounded-lg disabled:opacity-50">
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
