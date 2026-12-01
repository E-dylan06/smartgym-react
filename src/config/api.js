import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getToken } from './session';
export const DEFAULT_HOST = process.env.EXPO_PUBLIC_API_URL || '192.168.0.106';
export const PORT = '3000';
export function normalizeServer(input) {
  const value = String(input || '').trim().replace(/\/$/, '');
  const full = /^https?:\/\//i.test(value) ? value : `http://${value}${value.includes(':') ? '' : ':' + PORT}`;
  // No dependemos de la implementación parcial de URL de React Native.
  const match = /^(https?):\/\/([a-z0-9.-]+)(?::([0-9]{1,5}))?$/i.exec(full);
  if (!match || (match[3] && (+match[3] < 1 || +match[3] > 65535))) throw new Error('Ingresa una IP local o una URL HTTPS sin /api');
  const [,protocol,host,port] = match;
  const local = /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/i.test(host);
  if (protocol.toLowerCase() === 'http' && !local) throw new Error('Para servidores públicos utiliza HTTPS');
  return `${protocol.toLowerCase()}://${host.toLowerCase()}${port ? ':'+port : ''}`;
}
let server = normalizeServer(DEFAULT_HOST);
export const getServerUrl = async () => {
  const custom = await AsyncStorage.getItem('@smartgym_server_host');
  server = normalizeServer(custom || DEFAULT_HOST);
  return server;
};
export const getBaseUrl = async () => `${await getServerUrl()}/api`;
export const getFileUrl = path => !path ? null : /^https?:\/\//i.test(path) ? path : `${server}${path.startsWith('/') ? '' : '/'}${path}`;
let onInvalidSession = null;
export const setInvalidSessionHandler = handler => { onInvalidSession = handler; };
const api = axios.create({ timeout: 10000, headers: { 'Content-Type': 'application/json' } });
api.interceptors.request.use(async config => {
  config.baseURL = await getBaseUrl();
  const isPublicAuth = /^\/auth\/(login|register|forgot-password|reset-password)$/.test(config.url || '');
  const token = isPublicAuth ? null : await getToken();
  if (token) { config.headers.Authorization = `Bearer ${token}`; config.smartgymToken = token; }
  return config;
});
api.interceptors.response.use(response => response, async error => {
  const status = error.response?.status;
  const token = error.config?.smartgymToken;
  if (token && (status === 401 || (status === 403 && error.response?.data?.inactive)) && token === await getToken()) await onInvalidSession?.();
  return Promise.reject(error);
});
export default api;
