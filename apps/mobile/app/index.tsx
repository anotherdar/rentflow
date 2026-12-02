import { packageName } from '@rentflow/shared';
import { Text, View } from 'react-native';

export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>RentFlow</Text>
      <Text>{packageName}</Text>
    </View>
  );
}
