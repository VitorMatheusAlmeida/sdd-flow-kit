# Mobile

## Native apps (React Native, Expo)

- The platform governs structure, navigation and interaction. The brand enters through tint and color, display type, motion and content.
- Tells: "a ported website" on iOS; "an iOS app wearing an Android skin". Translate idioms between platforms; never transplant them.
- Tokens live in `DESIGN.md` exactly as on the web; the theme object of the app reads them. System faces are valid for interface text (`System` family) and need no license line.
- Motion uses the platform's native drivers; durations and curves come from the `motion` tokens; honor the OS reduced-motion setting.
- Haptics confirm an outcome, never decorate; one pattern per meaning.
- Respect safe areas; translucent bars only when `DESIGN.md` chooses them, with reduced-transparency support and contrast measured over the content behind.
- Native screens are reviewed by reading the captures in the walkthrough; the automatic design scan covers what runs in a browser, Expo web included.

## Web on phones

- Hover only with a fine pointer (`@media (hover: hover) and (pointer: fine)`).
- `100dvh` for app shells, `100svh` for heroes; `viewport-fit=cover` with safe-area insets.
- Inputs at least 16 px; never disable zoom; `touch-action: manipulation` on controls; `overscroll-behavior` on scroll containers; `theme-color` per color scheme.
- Targets at least 24 px everywhere and 44 px on touch widths; pagination dots and card icons keep a 24 px hit area even when the dot is drawn smaller.
- Interface illustrations built with DOM become tiny and unreadable at 390 px: mark them `inert` and `aria-hidden`.
- At 390 px titles drop to 40–50 % of desktop size; the boldness level shows through color, media and form.
- Verify on a real device when the feel cannot be judged from code.
