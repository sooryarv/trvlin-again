import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Whether the reader has asked for less movement in their phone's settings. */
export function useReduceMotion() {
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setIsOn);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setIsOn);
    return () => listener.remove();
  }, []);

  return isOn;
}
