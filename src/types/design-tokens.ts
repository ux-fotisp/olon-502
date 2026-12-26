export const ACCENT_TOKENS = ['neutral', 'terracotta', 'sage', 'slate', 'ink'] as const;

export type AccentToken = (typeof ACCENT_TOKENS)[number];
