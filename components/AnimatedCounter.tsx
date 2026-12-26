import React, { useEffect, useState } from 'react';
import { Text, TextStyle, StyleProp } from 'react-native';
import { formatMoney } from '../domain/calculations/money';
import { useAppStore } from '../store/useAppStore';

interface AnimatedCounterProps {
  valueMinor: number;
  currency?: string;
  showSign?: boolean;
  showDecimals?: boolean | 'auto';
  durationMs?: number;
  style?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

export function AnimatedCounter({
  valueMinor,
  currency = 'INR',
  showSign = false,
  showDecimals = false,
  durationMs = 550,
  style,
  accessibilityLabel,
}: AnimatedCounterProps) {
  const reducedMotion = useAppStore((s) => s.preferences?.reducedMotion ?? false);
  const [displayMinor, setDisplayMinor] = useState(valueMinor);

  useEffect(() => {
    if (reducedMotion || durationMs <= 0) {
      setDisplayMinor(valueMinor);
      return;
    }

    const startValue = displayMinor;
    const delta = valueMinor - startValue;
    if (delta === 0) return;

    const startTime = Date.now();
    let frameId = 0;

    const step = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayMinor(Math.round(startValue + delta * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayMinor(valueMinor);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueMinor, reducedMotion, durationMs]);

  const formatted = formatMoney(displayMinor, { currency, showSign, showDecimals });

  return (
    <Text style={style} accessibilityLabel={accessibilityLabel ?? formatted}>
      {formatted}
    </Text>
  );
}
