import { useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
// Callback estable: consulta al entrar y volver a una pantalla, sin bucles al renderizar.
export default function useRefreshOnFocus(refresh) {
  const latest = useRef(refresh);
  latest.current = refresh;
  useFocusEffect(useCallback(() => { void latest.current(); }, []));
}
