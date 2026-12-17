export type GestureState = 'idle' | 'pressing' | 'previewing' | 'suppress-click'
export type GestureEvent =
  { type: 'down' | 'hold' | 'up' | 'cancel' | 'click' } | { type: 'move'; distance: number }

export const HOLD_MS = 400
const SCROLL_TOLERANCE_PX = 10

export function gesture(state: GestureState, event: GestureEvent): GestureState {
  switch (event.type) {
    case 'down':
      return 'pressing'
    case 'hold':
      return state === 'pressing' ? 'previewing' : state
    case 'move':
      return state === 'pressing' && event.distance > SCROLL_TOLERANCE_PX ? 'idle' : state
    case 'up':
      return state === 'previewing' ? 'suppress-click' : 'idle'
    case 'cancel':
    case 'click':
      return 'idle'
  }
}
