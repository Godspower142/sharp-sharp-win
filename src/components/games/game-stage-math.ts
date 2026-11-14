/**
 * GameStage Scaling Mathematics
 *
 * Computes responsive container scaling for immersive game viewports.
 * - On mobile (< 768px, e.g. 360px): keeps native 100% width, no zoom/scale transform (scale = 1).
 * - On screens >= 768px (tablets & desktop): scales up to fit available viewport height (100dvh minus topbar),
 *   preserving game aspect ratio up to a maximum width of 1100px.
 */

export interface StageScaleOptions {
  baseWidth?: number; // Base mobile reference width (default 420px)
  baseHeight?: number; // Base mobile reference height (default 680px)
  topBarHeight?: number; // Slim top bar height in px (default 48px)
  horizontalPadding?: number; // Desktop horizontal padding in px (default 32px)
  verticalPadding?: number; // Desktop vertical padding in px (default 24px)
  maxDesktopWidth?: number; // Maximum scaled width constraint (default 1100px)
}

export interface StageScaleResult {
  scale: number;
  width: number;
  height: number;
  isScaled: boolean;
  topBarHeight: number;
}

export function calculateStageScale(
  viewportWidth: number,
  viewportHeight: number,
  options: StageScaleOptions = {}
): StageScaleResult {
  const {
    baseWidth = 420,
    baseHeight = 680,
    topBarHeight = 48,
    horizontalPadding = 32,
    verticalPadding = 24,
    maxDesktopWidth = 1100,
  } = options;

  // On mobile (< 768px), keep native layout (1:1 scale, 100% responsive width)
  if (viewportWidth < 768) {
    const availableHeight = Math.max(200, viewportHeight - topBarHeight);
    return {
      scale: 1,
      width: viewportWidth,
      height: availableHeight,
      isScaled: false,
      topBarHeight,
    };
  }

  // Desktop / Tablet (>= 768px): Scale up container to fit available height
  const availableHeight = Math.max(300, viewportHeight - topBarHeight - verticalPadding);
  const maxAllowedWidth = Math.min(viewportWidth - horizontalPadding, maxDesktopWidth);

  const scaleHeight = availableHeight / baseHeight;
  const scaleWidth = maxAllowedWidth / baseWidth;

  // Preserve aspect ratio; fit within available height and max width
  const scale = Math.min(scaleHeight, scaleWidth);
  const targetScale = Math.max(1, parseFloat(scale.toFixed(3)));

  const computedWidth = Math.min(maxDesktopWidth, Math.round(baseWidth * targetScale));
  const computedHeight = Math.round(baseHeight * targetScale);

  return {
    scale: targetScale,
    width: computedWidth,
    height: computedHeight,
    isScaled: true,
    topBarHeight,
  };
}

