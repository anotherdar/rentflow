export type MediaPreview = {
  kind: 'image' | 'pdf';
  src: string;
};

export function mediaPreview(value: string): MediaPreview {
  const trimmed = value.trim();
  if (trimmed.startsWith('data:application/pdf')) {
    return { kind: 'pdf', src: trimmed };
  }
  if (trimmed.startsWith('data:image/')) {
    return { kind: 'image', src: trimmed };
  }
  if (trimmed.startsWith('JVBERi')) {
    return { kind: 'pdf', src: `data:application/pdf;base64,${trimmed}` };
  }
  if (trimmed.startsWith('iVBOR')) {
    return { kind: 'image', src: `data:image/png;base64,${trimmed}` };
  }
  if (trimmed.startsWith('/9j/')) {
    return { kind: 'image', src: `data:image/jpeg;base64,${trimmed}` };
  }
  if (trimmed.startsWith('UklGR')) {
    return { kind: 'image', src: `data:image/webp;base64,${trimmed}` };
  }
  return { kind: 'image', src: `data:image/jpeg;base64,${trimmed}` };
}
