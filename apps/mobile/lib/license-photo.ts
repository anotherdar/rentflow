import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export const licenseLongSide = 1600;

export const licensePickerOptions: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.85,
  preferredAssetRepresentationMode:
    ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

export function licenseResize(
  width: number,
  height: number,
): { width: number } | { height: number } | null {
  if (Math.max(width, height) <= licenseLongSide) return null;
  if (width >= height) return { width: licenseLongSide };
  return { height: licenseLongSide };
}

export async function prepareLicensePhoto(
  asset: ImagePicker.ImagePickerAsset,
): Promise<string> {
  const context = ImageManipulator.manipulate(asset.uri);
  const resize = licenseResize(asset.width, asset.height);
  if (resize) context.resize(resize);
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.8,
  });
  return saved.uri;
}
