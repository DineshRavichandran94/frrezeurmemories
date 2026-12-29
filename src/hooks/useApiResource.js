import { useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage, getPublicResource } from '../lib/api.js';

export default function useApiResource(path, enabled = true) {
  const [requestId, setRequestId] = useState(0);
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const retry = useCallback(() => setRequestId((current) => current + 1), []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: '' });
      return undefined;
    }
    const controller = new AbortController();
    setState({ data: null, loading: true, error: '' });

    getPublicResource(path, { signal: controller.signal })
      .then((data) => setState({ data, loading: false, error: '' }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ data: null, loading: false, error: getApiErrorMessage(error) });
      });

    return () => controller.abort();
  }, [path, requestId, enabled]);

  return { ...state, retry };
}
