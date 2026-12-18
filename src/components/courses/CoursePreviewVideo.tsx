export interface CoursePreviewVideoProps {
  /** URL of the course's free preview video */
  src: string;
  /** Thumbnail shown before playback starts */
  poster?: string | null;
  courseTitle: string;
}

/**
 * CoursePreviewVideo
 *
 * Inline player for a course's free preview video on the course detail page.
 * Uses the native HTML5 player with controls; metadata-only preloading keeps
 * the initial page weight low.
 */
export function CoursePreviewVideo({ src, poster, courseTitle }: CoursePreviewVideoProps) {
  return (
    <video
      className="h-full w-full object-cover"
      src={src}
      poster={poster ?? undefined}
      controls
      preload="metadata"
      playsInline
      aria-label={`Preview video for ${courseTitle}`}
    >
      Your browser does not support the video tag.
    </video>
  );
}
