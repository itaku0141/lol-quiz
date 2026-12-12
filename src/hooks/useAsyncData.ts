import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

/**
 * 非同期データ取得の共通フック。
 * - アンマウント後・再実行後に古い結果で state を更新しない（キャンセルガード）
 * - reload() で再取得できる
 *
 * fetcher は呼び出し側で useCallback するか、deps で再実行条件を指定すること。
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  errorMessage: string,
  deps: unknown[] = []
): { state: AsyncState<T>; reload: () => void } {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const requestIdRef = useRef(0);

  const load = useCallback(() => {
    const requestId = ++requestIdRef.current;
    setState({ status: 'loading' });
    fetcher()
      .then((data) => {
        if (requestIdRef.current === requestId) {
          setState({ status: 'ready', data });
        }
      })
      .catch(() => {
        if (requestIdRef.current === requestId) {
          setState({ status: 'error', message: errorMessage });
        }
      });
    // fetcher / errorMessage の同一性ではなく deps で再実行を制御する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
    return () => {
      // アンマウント後は結果を反映しない
      requestIdRef.current += 1;
    };
  }, [load]);

  return { state, reload: load };
}
