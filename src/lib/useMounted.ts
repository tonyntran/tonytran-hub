import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** False on the server and while hydrating, true afterwards. */
export function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false)
}
