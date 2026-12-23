import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { MaterialIcons } from '@expo/vector-icons';
import { forwardRef, useCallback, useRef } from 'react';
import { Pressable } from 'react-native';
import { Text } from '@/components/ui/text';

type LicenseSourceSheetProps = {
  title: string;
  cameraLabel: string;
  libraryLabel: string;
  onCamera: () => void;
  onLibrary: () => void;
};

export const LicenseSourceSheet = forwardRef<
  BottomSheetModal,
  LicenseSourceSheetProps
>(function LicenseSourceSheet(
  { title, cameraLabel, libraryLabel, onCamera, onLibrary },
  ref,
) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const pending = useRef<'camera' | 'library' | null>(null);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={(node) => {
        sheetRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
          return;
        }
        if (ref) {
          ref.current = node;
        }
      }}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: '#1E1E1E' }}
      handleIndicatorStyle={{ backgroundColor: '#5F5E5E' }}
      onDismiss={() => {
        const source = pending.current;
        pending.current = null;
        if (source === 'camera') {
          onCamera();
          return;
        }
        if (source === 'library') {
          onLibrary();
        }
      }}
    >
      <BottomSheetView className="gap-gutter-sm px-page-margin pb-section">
        <Text className="font-headline text-headline-md text-on-surface">
          {title}
        </Text>
        <Option
          icon="photo-camera"
          label={cameraLabel}
          onPress={() => {
            pending.current = 'camera';
            sheetRef.current?.dismiss();
          }}
        />
        <Option
          icon="photo-library"
          label={libraryLabel}
          onPress={() => {
            pending.current = 'library';
            sheetRef.current?.dismiss();
          }}
        />
      </BottomSheetView>
    </BottomSheetModal>
  );
});

function Option({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center justify-center gap-gutter-sm rounded-md bg-surface-container-high px-gutter-xl py-gutter-lg"
    >
      <MaterialIcons name={icon} size={18} color="#FFFFFF" />
      <Text className="font-headline text-label-lg text-on-surface">
        {label}
      </Text>
    </Pressable>
  );
}
