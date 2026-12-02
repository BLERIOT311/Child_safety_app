// Colours used across the app, for light and dark mode.
import { useColorScheme } from 'react-native';

const light = {
  bg: '#f4f6fb',
  card: '#ffffff',
  ink: '#0b0d14',
  mute: '#4a5064',
  line: '#d5dcf2',
  primary: '#1240e0',
  primaryInk: '#ffffff',
  danger: '#d93025',
  ok: '#0f8a4b',
  warn: '#b07400',
  zoneFill: 'rgba(18, 64, 224, 0.12)',
  zoneLine: 'rgba(18, 64, 224, 0.8)',
  zoneOffFill: 'rgba(110, 110, 120, 0.10)',
  zoneOffLine: 'rgba(110, 110, 120, 0.7)',
};

const dark = {
  ...light,
  bg: '#0a0d18',
  card: '#161b2c',
  ink: '#e9ecf5',
  mute: '#a3abc2',
  line: '#26304f',
  primary: '#5b7cff',
  danger: '#ff6b5e',
  ok: '#3ad58a',
  warn: '#f0b400',
};

export function useTheme() {
  return useColorScheme() === 'dark' ? dark : light;
}
