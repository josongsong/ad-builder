export type ElementType = 'image' | 'text' | 'canvas';

export interface ThemeColors {
  bg: {
    primary: string;
    secondary: string;
    tertiary: string;
    hover: string;
    active: string;
    element: string;
    selected: string;
  };
  border: {
    primary: string;
    secondary: string;
    element: string;
  };
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    muted: string;
  };
}

export const PRIMARY_COLOR = '#d946ef';
export const PRIMARY_COLOR_LIGHT = '#f0abfc';
export const PRIMARY_COLOR_DARK = '#a21caf';

export type ConnectionSide = 'top' | 'right' | 'bottom' | 'left';

export interface Connection {
  id: string;
  fromId: string;
  toId: string;
  fromSide: ConnectionSide;
  toSide: ConnectionSide;
}

