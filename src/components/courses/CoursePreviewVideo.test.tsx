import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CoursePreviewVideo } from './CoursePreviewVideo';

describe('CoursePreviewVideo', () => {
  it('renders a native video player with controls for the preview URL', () => {
    render(
      <CoursePreviewVideo
        src="https://cdn.example.com/preview.mp4"
        poster="https://cdn.example.com/thumb.jpg"
        courseTitle="Soroban Basics"
      />,
    );

    const video = screen.getByLabelText('Preview video for Soroban Basics');
    expect(video.tagName).toBe('VIDEO');
    expect(video).toHaveAttribute('src', 'https://cdn.example.com/preview.mp4');
    expect(video).toHaveAttribute('poster', 'https://cdn.example.com/thumb.jpg');
    expect(video).toHaveAttribute('controls');
    expect(video).toHaveAttribute('preload', 'metadata');
  });

  it('omits the poster attribute when no thumbnail is provided', () => {
    render(
      <CoursePreviewVideo
        src="https://cdn.example.com/preview.mp4"
        poster={null}
        courseTitle="Soroban Basics"
      />,
    );

    expect(screen.getByLabelText('Preview video for Soroban Basics')).not.toHaveAttribute('poster');
  });
});
