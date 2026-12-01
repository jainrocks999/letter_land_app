import { useCallback, useState } from 'react';
import { LayoutChangeEvent, Platform } from 'react-native';
import { isTablet, rf } from '../utils/responsive';
import { usePortraitInsets, usePortraitStage } from '../utils/orientation';

interface CompactLayoutOptions {
  /** Set false to leave the layout untouched (e.g. iPad/Android). */
  enabled?: boolean;
  /** Lower bound so content never gets too small. */
  minScale?: number;
  /** Extra shrink so content never touches the banner. */
  safety?: number;
}

/**
 * The banner takes up space at the bottom of the screen, reducing the
 * available height. This hook measures the screen's actual height and
 * adjusts `rf()`-based sizes proportionally to make the layout more compact.
 * It works without a ScrollView, preventing content from overlapping the banner.
 *
 * By default, it is active only on iPhone devices.
 */
const useCompactLayout = ({
  enabled = Platform.OS === 'ios' && !isTablet(),
  minScale = 0.8,
  safety = 0.94,
}: CompactLayoutOptions = {}) => {
  const [availableHeight, setAvailableHeight] = useState(0);
  const { contentHeight } = usePortraitStage();
  const insets = usePortraitInsets();
  const fullHeight = contentHeight - insets.top - insets.bottom;
  const heightRatio =
    availableHeight > 0 && fullHeight > 0 ? availableHeight / fullHeight : 1;
  const scale =
    enabled && heightRatio < 0.995
      ? Math.max(minScale, heightRatio * safety)
      : 1;

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;
    setAvailableHeight(prev =>
      Math.abs(prev - nextHeight) > 0.5 ? nextHeight : prev,
    );
  }, []);

  const rv = useCallback((size: number) => rf(size * scale), [scale]);

  return { scale, rv, onLayout };
};

export default useCompactLayout;
