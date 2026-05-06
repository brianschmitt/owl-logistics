import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from '../types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigate<T extends keyof RootStackParamList>(name: T, params?: RootStackParamList[T]) {
  if (navigationRef.isReady()) {
    (navigationRef.navigate as any)(name, params);
  }
}