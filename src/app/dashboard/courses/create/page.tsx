'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, AlertCircle, Upload } from 'lucide-react';
import { registerCourseOnChain } from '@/lib/stellar/contract';
import { coursesApi, uploadsApi } from '@/lib/api/services';
import { useAuthStore } from '@/lib/hooks/use-auth-store';
import { generateCourseId, usdcToStroops } from '@/lib/utils';
import { TagInput } from '@/components/ui/TagInput';

const USDC_ADDRESS = process.env.NEXT_PUBLIC_USDC_ADDRESS!;

const CATEGORIES = [
  'Tailoring', 'Makeup Artistry', 'Baking', 'Hairstyling',
  'Photography', 'Nail Technology', 'Fashion Design', 'Eyelash Extension',
  'Other',
];

function getSubmitErrorMessage(err: any): string {
  // Axios leaves `response` undefined when no reply arrived (offline, DNS, timeout).
  if (err?.isAxiosError && !err.response) {
    return 'Network error: could not reach the server. Check your connection and try again.';
  }
  return err?.message ?? 'Something went wrong. Please try again.';
}

export default function CreateCoursePage() {
  const router = useRouter();
  const { address } = useAuthStore();

  const [title,       setTitle]       = useState('');
  const [description, setDescription] = useState('');
  const [category,    setCategory]    = useState('');
  const [level,       setLevel]       = useState('Beginner');
  const [language,    setLanguage]    = useState('English');
  const [price,       setPrice]       = useState('');
  const [tags,        setTags]        = useState<string[]>([]);
  const [thumbnail,   setThumbnail]   = useState<File | null>(null);
  const [thumbnailUrl,setThumbnailUrl]= useState('');
  const [loading,     setLoading]     = useState(false);
  const [txStep,      setTxStep]      = useState('');
  const [error,       setError]       = useState<string | null>(null);
  const [isDragging,  setIsDragging]  = useState(false);

  const courseId = generateCourseId(category || 'COURSE');

  const uploadThumbnail = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file for the thumbnail.');
      return;
    }
    setError(null);
    setThumbnail(file);
    try {
      const { url } = await uploadsApi.upload(file, 'thumbnail');
      setThumbnailUrl(url);
    } catch (err) {
      console.error('Thumbnail upload failed', err);
    }
  };

  const handleThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadThumbnail(file);
  };

  const handleThumbnailDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadThumbnail(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) {
      setError('Connect your wallet to create a course.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      // 1. Create course draft in backend
      setTxStep('Creating course record…');
      await coursesApi.create({
        courseId,
        title,
        description,
        category,
        level,
        language,
        thumbnailUrl: thumbnailUrl || undefined,
        price: parseFloat(price),
      });

      // 2. Register on-chain
      setTxStep('Registering on Stellar — sign in Freighter…');
      const txHash = await registerCourseOnChain({
        callerAddress:  address,
        courseId,
        price:          usdcToStroops(price),
        tokenAddress:   USDC_ADDRESS,
      });

      // 3. Submit for review
      setTxStep('Submitting for admin review…');
      await coursesApi.submitForReview(courseId, txHash);

      router.push(`/dashboard/instructor`);
    } catch (err: any) {
      setError(getSubmitErrorMessage(err));
    } finally {
      setLoading(false);
      setTxStep('');
    }
  };

  return (
    <div className="max-w-2xl">
      <Link href="/dashboard/instructor"
        className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900 mb-5 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </Link>

      <h1 className="section-heading mb-1">Create a new course</h1>
      <p className="text-sm text-ink-500 mb-6">
        Fill in the details below. After submission, your course will be reviewed by the SorobanLard team before going live.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Basic info */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink-900 mb-4">Course details</h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="course-id" className="label">Course ID</label>
              <input id="course-id" value={courseId} readOnly
                className="input bg-ink-50 text-ink-400 font-mono text-xs" />
              <p className="text-xs text-ink-400 mt-1">Auto-generated unique identifier</p>
            </div>
            <div>
              <label htmlFor="course-title" className="label">Course title <span className="text-red-500">*</span></label>
              <input
                id="course-title"
                placeholder="e.g. Professional Tailoring from Scratch"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="input"
              />
            </div>
            <div>
              <label htmlFor="course-description" className="label">Description</label>
              <textarea
                id="course-description"
                placeholder="What will students learn in this course?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="textarea"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="course-category" className="label">Category <span className="text-red-500">*</span></label>
                <select
                  id="course-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className="select"
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="course-level" className="label">Level</label>
                <select id="course-level" value={level} onChange={(e) => setLevel(e.target.value)} className="select">
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="course-language" className="label">Language</label>
              <select id="course-language" value={language} onChange={(e) => setLanguage(e.target.value)} className="select">
                <option>English</option>
                <option>Yoruba</option>
                <option>Hausa</option>
                <option>Igbo</option>
                <option>French</option>
                <option>Pidgin</option>
              </select>
            </div>

            <div>
              <label className="label" htmlFor="course-tags">
                Skills &amp; tags
              </label>
              <TagInput
                id="course-tags"
                value={tags}
                onChange={setTags}
                placeholder="e.g. Tailoring, Hand sewing…"
              />
              <p className="mt-1 text-xs text-ink-400">
                Helps students discover your course by topic or skill.
              </p>
            </div>
          </div>
        </div>

        {/* Thumbnail */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink-900 mb-4">Course thumbnail</h2>
          <label
            className="block"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleThumbnailDrop}
          >
            <input
              type="file"
              accept="image/*"
              onChange={handleThumbnail}
              className="sr-only"
            />
            <div className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-saffron-400 bg-saffron-50'
                : thumbnailUrl
                  ? 'border-leaf-300 bg-leaf-50'
                  : 'border-ink-200 hover:border-saffron-300 hover:bg-saffron-50'
            }`}>
              {thumbnailUrl ? (
                <div>
                  <img src={thumbnailUrl} alt="Thumbnail" className="h-24 mx-auto rounded-lg object-cover mb-2" />
                  <p className="text-xs text-leaf-600 font-medium">Thumbnail uploaded ✓</p>
                </div>
              ) : (
                <>
                  <Upload className="w-6 h-6 text-ink-300 mx-auto mb-2" />
                  <p className="text-sm text-ink-500">
                    {isDragging ? 'Drop image to upload' : 'Click or drag and drop to upload thumbnail'}
                  </p>
                  <p className="text-xs text-ink-400 mt-1">PNG, JPG up to 5MB</p>
                </>
              )}
            </div>
          </label>
        </div>

        {/* Pricing */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink-900 mb-4">Pricing</h2>
          <div>
            <label htmlFor="course-price" className="label">Course price (USDC) <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-ink-400">$</span>
              <input
                id="course-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="50.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                className="input pl-7"
              />
            </div>
            <p className="text-xs text-ink-400 mt-1.5">
              Platform keeps 20% · You receive 80% of each enrollment payment
            </p>
          </div>
        </div>

        {/* Submit — error is shown here, next to the button that triggered it */}
        <div className="space-y-3">
          {error && (
            <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-100 flex gap-3">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}
          <div className="flex items-center gap-3">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" />{txStep || 'Processing…'}</>
                : 'Register course & submit for review'
              }
            </button>
            <Link href="/dashboard/instructor" className="btn-secondary">Cancel</Link>
          </div>
        </div>

        <p className="text-xs text-ink-400 text-center">
          This will open Freighter to sign the on-chain registration. Your course will be reviewed within 48 hours.
        </p>
      </form>
    </div>
  );
}
