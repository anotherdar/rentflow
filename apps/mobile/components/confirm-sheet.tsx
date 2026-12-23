import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useRef } from 'react';
import { View } from 'react-native';
import { PrimaryButton } from '@/components/primary-button';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

type ConfirmSheetProps = {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
};

export const ConfirmSheet = forwardRef<BottomSheetModal, ConfirmSheetProps>(
  function ConfirmSheet(
    { title, body, confirmLabel, cancelLabel, onConfirm },
    ref,
  ) {
    const sheetRef = useRef<BottomSheetModal>(null);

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
      >
        <BottomSheetView className="gap-gutter-lg px-page-margin pb-section">
          <View className="gap-gutter-sm">
            <Text className="font-headline text-headline-md text-on-surface">
              {title}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {body}
            </Text>
          </View>
          <View className="gap-gutter-sm">
            <PrimaryButton
              label={confirmLabel}
              onPress={() => {
                sheetRef.current?.dismiss();
                onConfirm();
              }}
            />
            <Button
              className="h-auto w-full border border-surface-container-high bg-surface-container shadow-none"
              onPress={() => sheetRef.current?.dismiss()}
            >
              <Text className="font-headline text-label-lg text-on-surface">
                {cancelLabel}
              </Text>
            </Button>
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);
