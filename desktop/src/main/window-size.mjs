// Opening size of the main window. The baseline is a 720p screen (1280 × 720): the window opens at that size,
// or smaller when the screen's work area (without taskbar or dock) is smaller, so it never opens partly off-screen.
export const BASE_WINDOW = Object.freeze({ width: 1280, height: 720 });

export function initialWindowSize(workArea, base = BASE_WINDOW) {
    const width = Number.isFinite(workArea?.width) && workArea.width > 0 ? workArea.width : base.width;
    const height = Number.isFinite(workArea?.height) && workArea.height > 0 ? workArea.height : base.height;
    return { width: Math.min(base.width, Math.floor(width)), height: Math.min(base.height, Math.floor(height)) };
}
