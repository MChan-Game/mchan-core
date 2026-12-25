// Pantallas y componentes comunes para juegos en React
export { MchanProvider, useMchan, type MchanContext, type MchanProviderProps, type Prefs } from './context.js';
export { Avatar, BottomSheet, BrandLogo, Button, Tabs } from './ui.js';
export { useBadges } from './badges.js';
export { ShareSheet } from './ShareSheet.js';
export { AchievementsSheet, RankingSheet, RulesSheet, SettingsSheet, type SheetKind } from './sheets.js';
export {
  EntryScreen,
  GameScreen,
  GameShell,
  ResultsScreen,
  type ResultStats,
  WaitingRoom,
  useShell,
  type EntryScreenProps,
  type GameShellProps,
  type LobbyPlayer,
  type ResultRow,
  type WaitingRoomProps,
} from './screens.js';
export { toast, Toaster, type Toast } from './toast.js';
export { SpanishCard } from './SpanishCard.js';
export { SearchScreen, type SearchScreenProps } from './SearchScreen.js';
export { DuelScreens, useDuel, type Duel, type DuelRoom, type DuelScreensProps } from './duel.js';
export { SharedScreen, type SharedScreenPhase, type SharedScreenProps } from './SharedScreen.js';
export { QrCode, qrMatrix } from './qr.js';
