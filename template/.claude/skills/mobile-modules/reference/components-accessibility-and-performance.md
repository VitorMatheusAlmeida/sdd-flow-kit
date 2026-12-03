# Components, accessibility and performance

## Principle

A component does **one thing**. `ui` presents through props and theme tokens; the `feature` fetches and decides. **Accessibility is part of done** for every control. **Performance is measured in release builds on representative devices**, never copied from a generic target.

## Why

A screen reader user hits the same journey as everyone else: a button without a name or a QR screen with no spoken result is a broken product. A performance rule copied from a blog optimises the wrong thing on the wrong device.

## Components

- `ui` receives props and callbacks; no data fetching, no navigation, no device API (MM-02.3).
- Style through variants and **theme tokens** (colour, spacing, type). A page composes components without passing appearance overrides.
- A list item is a component with a stable key; long lists use a virtualised list.
- Loading, empty and error are components, reused by every read (see [`errors-and-feedback.md`](errors-and-feedback.md)).

## Accessibility

Targets: **VoiceOver on iOS** and **TalkBack on Android** complete every critical journey.

- Every control exposes **name, role, state and action** (`accessibilityLabel`, `accessibilityRole`, `accessibilityState`) (MM-06.4).
- **Touch targets:** at least **44 × 44 pt** on iOS and **48 × 48 dp** on Android (MM-06.5).
- **Font scaling stays on** (Dynamic Type and Android font scale). Layouts survive the largest sizes; no `allowFontScaling={false}` on content (MM-06.6).
- **Focus** returns to a sensible element after a modal closes or a navigation ends.
- **Announce** async results and errors: scan success, permission change, sync finished.
- Never rely only on colour, gesture, vibration or sound.
- **QR scanner:** offer a non-camera alternative and an announced result. **The raw QR payload is never read aloud** (MM-06.7).

## Performance

- **Baseline before optimising.** Measure on a **release build** and on **representative devices**, including a modest Android: cold start, time to first scan, dropped frames, JS and UI thread load, memory, database time, sync duration, image cost, network and battery.
- Budgets and regression limits come from the baseline, not from a copied number (MM-06.8).
- Typical fixes after measuring: virtualise long lists, resize images, defer heavy work after interactions, avoid re-render storms with stable props, move expensive work off the JS thread.
- Do not add `memo`, `useMemo` or `useCallback` without a profile showing the pain.

## Example

```tsx
// enrollments/ui/enrollment-pass-card.tsx
export function EnrollmentPassCard({ courseTitle, validUntilLabel, onShowQr }: Props) {
  return (
    <View accessible accessibilityRole="summary" accessibilityLabel={`${courseTitle}. ${validUntilLabel}`}>
      <Text>{courseTitle}</Text>
      <Pressable
        onPress={onShowQr}
        accessibilityRole="button"
        accessibilityLabel="Mostrar QR da matrícula"
        style={{ minHeight: 48, minWidth: 48 }}
      >
        <Text>Mostrar QR</Text>
      </Pressable>
    </View>
  );
}
```

## Checklist

- MM-06.4 every control has name, role, state and action;
- MM-06.5 touch targets meet 44 pt (iOS) and 48 dp (Android);
- MM-06.6 font scaling is not disabled and layouts survive large sizes;
- MM-06.7 the scanner has an alternative and the raw payload is never read aloud;
- MM-06.8 performance claims come from a release-build baseline on representative devices;
- MM-02.3 `ui` does not fetch data.

## Cross-links

- Web components: `../../frontend-modules/reference/components.md`.
- Design intent: the project's configured design skill.
- Tests for accessibility: [`testing-and-release.md`](testing-and-release.md).

## Sources

- [React Native accessibility](https://reactnative.dev/docs/accessibility)
- [Apple HIG, accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps)
- [React Native performance](https://reactnative.dev/docs/performance)
- [Android Macrobenchmark](https://developer.android.com/studio/profile/macrobenchmark)
