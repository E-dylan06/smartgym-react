import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import api, { setInvalidSessionHandler } from '../config/api';
import { getToken, saveToken, clearToken, clearPrivateCache } from '../config/session';
const AuthContext = createContext();
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);
  const logout = async () => {
    setUser(null); setToken(null);
    await clearToken(); await clearPrivateCache();
  };
  const restore = async () => {
    const stored = await getToken();
    if (!stored) return { ok: false, message: 'Primero inicia sesión con tu contraseña.' };
    const res = await api.get('/auth/me');
    if (!res.data.ok) return { ok: false, message: 'Sesión inválida.' };
    setUser(res.data.data.usuario); setToken(stored);
    return { ok: true };
  };
  useEffect(() => {
    setInvalidSessionHandler(logout);
    (async () => {
      try {
        // Las sesiones antiguas en almacenamiento sin cifrar se eliminan.
        await AsyncStorage.multiRemove(['@smartgym_token','@smartgym_user']);
        const biometric = await LocalAuthentication.hasHardwareAsync() && await LocalAuthentication.isEnrolledAsync();
        setIsBiometricSupported(biometric);
        // Si hay biometría, el usuario desbloquea la sesión desde el login.
        if (!biometric && await getToken()) await restore();
      } catch (error) { console.warn('No se pudo restaurar sesión:', error.message); }
      finally { setIsLoading(false); }
    })();
    return () => setInvalidSessionHandler(null);
  }, []);
  const startSession = async (res) => {
    if (!res.data.ok) return { ok: false, message: res.data.message };
    const { usuario, token: jwtToken } = res.data.data;
    await clearPrivateCache(); await saveToken(jwtToken);
    setUser(usuario); setToken(jwtToken);
    return { ok: true, usuario };
  };
  const login = async (loginIdentifier, contrasenia) => {
    const result = await startSession(await api.post('/auth/login', { login: loginIdentifier, contrasenia }));
    if (result.ok) await AsyncStorage.setItem('@smartgym_last_login', loginIdentifier);
    return result;
  };
  const register = async userData => startSession(await api.post('/auth/register', userData));
  const authenticateWithBiometrics = async () => {
    try {
      if (!isBiometricSupported) return { ok: false, message: 'Biometría no configurada.' };
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Desbloquea SmartGym', fallbackLabel: 'Usar contraseña' });
      return result.success ? await restore() : { ok: false, message: 'Autenticación cancelada.' };
    } catch (e) { return { ok: false, message: e.response?.data?.message || e.message }; }
  };
  const updateUserData = async data => setUser(prev => ({ ...prev, ...data }));
  return <AuthContext.Provider value={{user,token,isLoading,isAuthenticated:!!token,isBiometricSupported,login,register,logout,updateUserData,authenticateWithBiometrics}}>{children}</AuthContext.Provider>;
};
export const useAuth = () => useContext(AuthContext);
