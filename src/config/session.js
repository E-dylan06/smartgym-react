import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
const KEY = 'smartgym_token_v1';
export const getToken = () => SecureStore.getItemAsync(KEY);
export const saveToken = token => SecureStore.setItemAsync(KEY, token);
export const clearToken = () => SecureStore.deleteItemAsync(KEY);
export const clearPrivateCache = () => AsyncStorage.multiRemove(['@smartgym_token','@smartgym_user','@smartgym_cache_horarios','@smartgym_cache_reservas']);
