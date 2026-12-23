import { MaterialIcons } from '@expo/vector-icons';
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import { Platform, Pressable, View } from 'react-native';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';

type FieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder: string;
  error?: string;
  secure?: boolean;
  visible?: boolean;
  onToggle?: () => void;
  toggleLabel?: string;
  keyboard?: 'email-address' | 'phone-pad' | 'default';
};

export function AuthField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  error,
  secure = false,
  visible = false,
  onToggle,
  toggleLabel,
  keyboard = 'default',
}: FieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <View className="gap-gutter-xs">
          <Label className="font-label text-label-md text-on-surface-variant">
            {label}
          </Label>
          <View className="h-12 flex-row items-center overflow-hidden rounded border border-surface-container-high bg-surface-container px-gutter-lg">
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={placeholder}
              placeholderTextColor="#ADABAA"
              secureTextEntry={secure && !visible}
              keyboardType={keyboard}
              autoCapitalize={
                keyboard === 'email-address' ? 'none' : 'sentences'
              }
              textAlignVertical="center"
              underlineColorAndroid="transparent"
              style={
                Platform.OS === 'android'
                  ? {
                      height: 48,
                      includeFontPadding: false,
                      paddingVertical: 0,
                    }
                  : { height: 48, paddingVertical: 0 }
              }
              className="flex-1 border-0 bg-transparent p-0 font-body text-body-lg text-on-surface shadow-none"
            />
            {onToggle ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={toggleLabel}
                onPress={onToggle}
                className="ml-gutter-sm p-gutter-xs"
              >
                <MaterialIcons
                  name={visible ? 'visibility-off' : 'visibility'}
                  size={22}
                  color="#ADABAA"
                />
              </Pressable>
            ) : null}
          </View>
          {error ? (
            <Text className="font-body text-body-sm text-error">{error}</Text>
          ) : null}
        </View>
      )}
    />
  );
}
