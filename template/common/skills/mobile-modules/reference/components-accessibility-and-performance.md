# Components, accessibility and performance

## Principle

A component does **one thing**. `ui` presents through props and theme tokens; the `feature` fetches and decides. **Accessibility is part of done** for every control. **Performance is measured in release builds on representative devices**, never copied from a generic target.

## Why

A screen reader user walks the same journey as everyone else: a button without a name or a scanner with no spoken result is a broken product. A performance rule copied from a blog optimises the wrong thing on the wrong device.

## Components

- `ui` receives props and callbacks; no data fetching, no navigation, no native module (MM-02.3).
- Style through variants and **theme tokens** (colour, spacing, type). A screen composes components without passing appearance overrides.
- A list item is a component with a stable key; long lists use a virtualised list.
- Loading, empty and error are components reused by every read.
- One-thing functions and names that reveal intent: `../../clean-code/reference/functions.md` and `names.md`.

## Accessibility

**VoiceOver on iOS** and **TalkBack on Android** complete every critical journey.

- Every control exposes **name, role, state and action** (`accessibilityLabel`, `accessibilityRole`, `accessibilityState`) (MM-06.4).
- **Touch targets:** at least **44 × 44 pt** on iOS and **48 × 48 dp** on Android (MM-06.5).
- **Font scaling stays on**; layouts survive the largest sizes; no `allowFontScaling={false}` on content (MM-06.6).
- **Focus** returns to a sensible element after a modal closes or a navigation ends.
- **Announce** async results and errors.
- Never rely only on colour, gesture, vibration or sound.
- **Camera journeys** offer a non-camera alternative and an announced result; the raw scanned payload is never read aloud (MM-06.7).

## Journey UX review

Architecture and accessibility do not prove that a person can find or learn a journey. Before fixing navigation or a critical flow:

- run a **cognitive walkthrough** with a cross-functional group: at each step ask whether a first-time user has the goal, finds the action, understands it and sees useful feedback;
- run **tree testing** when labels, destinations or navigation hierarchy change;
- observe representative people doing realistic tasks; record completion without help, time, error, recovery, abandonment and first destination;
- test interruption (background, app restart, network loss), return and cancellation; a journey that only works straight through is incomplete;
- measure each critical task separately. An aggregate success rate must not hide a bad checkout, login or staff operation (MM-06.9).

These methods evaluate product intent; they do not authorize a product decision. Tabs, labels, targets and time budgets belong in the spec after evidence.

## Performance

- **Baseline before optimising,** on a **release build** and **representative devices**, including a modest Android: cold start, dropped frames, JS and UI thread load, memory, database time, image cost, network and battery.
- Budgets come from the baseline, not from a copied number (MM-06.8).
- Typical fixes after measuring: virtualise long lists, resize images, defer heavy work after interactions, keep props stable, move expensive work off the JS thread.

## Example

```tsx
// enrollments/ui/lesson-row.tsx
export function LessonRow({ title, durationLabel, completed, onComplete, pending }: Props) {
  return (
    <View accessible accessibilityLabel={`${title}, ${durationLabel}${completed ? ', completed' : ''}`}>
      <Text>{title}</Text>
      {onComplete && (
        <Pressable
          onPress={onComplete}
          disabled={pending}
          accessibilityRole="button"
          accessibilityState={{ disabled: pending, busy: pending }}
          accessibilityLabel={`Concluir aula ${title}`}
          style={{ minHeight: 48, minWidth: 48 }}
        >
          <Text>Concluir</Text>
        </Pressable>
      )}
    </View>
  );
}
```

## Checklist

- MM-06.4 every control has name, role, state and action;
- MM-06.5 touch targets meet 44 pt (iOS) and 48 dp (Android);
- MM-06.6 font scaling is not disabled and layouts survive large sizes;
- MM-06.7 camera journeys have an alternative and never read the raw payload aloud;
- MM-06.8 performance claims come from a release-build baseline on representative devices;
- MM-06.9 each critical journey is inspected for learnability and tested as a realistic task, with per-task measures;
- MM-02.3 `ui` does not fetch data.

## Sources

- [React Native accessibility](https://reactnative.dev/docs/accessibility)
- [Apple HIG, accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps)
- [React Native performance](https://reactnative.dev/docs/performance)
- [Nielsen Norman Group: cognitive walkthroughs](https://www.nngroup.com/articles/cognitive-walkthroughs/)
- [Nielsen Norman Group: tree testing](https://www.nngroup.com/articles/tree-testing/)
- [Nielsen Norman Group: usability](https://www.nngroup.com/articles/usability-101-introduction-to-usability/)
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
