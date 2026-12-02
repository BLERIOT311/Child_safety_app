// The parent's SafeTag device. The MVP supports one child per parent, so the
// app uses the first device; the server already allows more for later.
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from './api';

const DeviceContext = createContext(null);

export function DeviceProvider({ children }) {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(
    () =>
      api
        .getDevices()
        .then((list) => {
          setDevices(list);
          setError(null);
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    let active = true;
    api
      .getDevices()
      .then((list) => active && setDevices(list))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ device: devices[0] || null, devices, loading, error, reload }),
    [devices, loading, error, reload]
  );
  return createElement(DeviceContext.Provider, { value }, children);
}

export function useDevice() {
  return useContext(DeviceContext);
}
