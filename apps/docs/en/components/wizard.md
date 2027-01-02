# Wizard

`VWizard` is available only on the experimental `weapp-react` profile for WeChat mini programs. It displays progress, the current step and navigation buttons. Supply the step content yourself, or use [Onboarding Flow](/en/blocks/application-blocks#onboarding-flow-react) for instructions and [Step Form](/en/blocks/application-blocks#step-form-react) for data entry.

## Setup

Install the host dependencies and enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). Choose one installation path:

- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Import `VWizard`, `VWizardProps` and `WizardStep` by name from `@varo-ui/react`, and `createReactPage` from `@varo-ui/react/page`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react wizard utils/react-page`. Append `input` to the same command to use the example below. Install the dependencies reported by the CLI. Import the wizard and its types from `../../components/ui/wizard`, `VInput` from `../../components/ui/input` and `createReactPage` from `../../lib/varo-react-page`. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet.

## Controlled wizard

Save this npm example as `src/pages/wizard/view.tsx`. Register `Page(createReactPage(WizardDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Enter a destination, go forward, then go back to edit it. The page retains the draft and shows the confirmation only after you finish.

```tsx
import type { WizardStep } from '@varo-ui/react'
import { VInput, VWizard } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const steps: readonly WizardStep[] = [
  { id: 'trip', title: 'Trip details', description: 'Enter your destination.' },
  { id: 'review', title: 'Review trip' },
]

export function WizardDemo() {
  const [current, setCurrent] = useState(0)
  const [destination, setDestination] = useState('')
  const [result, setResult] = useState('')
  if (result) { return <Text>{result}</Text> }

  return (
    <VWizard
      title="Trip setup"
      steps={steps}
      current={current}
      onChange={setCurrent}
      previousText="Back"
      nextText="Next"
      finishText="Finish"
      closeText="Close"
      nextDisabled={!destination.trim()}
      actionKey={destination}
      onFinish={() => setResult(`Confirmed: ${destination.trim()}`)}
      onClose={() => setResult('Canceled')}
    >
      {index => index === 0
        ? <VInput label="Destination" value={destination} onChange={setDestination} />
        : <Text>{destination.trim()}</Text>}
    </VWizard>
  )
}
```

At the page root, this example uses plain input and fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin. Count extra wrappers and host nodes in your children. Use a fragment to place controls side by side in the tree. Setting `maxLength` on [VInput](/en/components/input#weapp-react) requires [varoReactHosts()](/en/guide/installation#weapp-react-hosts).

## Steps and actions

- `VWizardProps` requires `steps: readonly WizardStep[]`. Each step is `{ id: string, title: string, description?: string }`. Use stable, unique IDs. Duplicate IDs, blank IDs and blank step titles throw. The optional `title` labels the whole wizard. `id`, `className` and `style` apply to the `.varo-wizard` root.
- `current` is zero-based. Progress shows the one-based step number and total. In controlled mode `onChange(next)` requests a move; update `current` to accept it. Without `onChange`, a controlled wizard cannot switch steps. Omit `current` for local navigation initialized once by `defaultCurrent` (default `0`).
- An empty array, an out-of-range index or a non-integer index shows an empty message without selecting another step, rendering step content or offering navigation. Close remains available if `onClose` is provided.
- `children` accepts a `ReactNode` or `(index: number) => ReactNode`. Switching step IDs remounts the step content, so keep cross-step values in the parent. Changes to step content, order, locks or `actionKey` (string or number) invalidate old button taps. Use `actionKey` for the revision an action applies to instead of changing the wizard's React `key`. Changing only `actionKey` does not remount the input.
- `previousText`, `nextText`, `finishText` and `closeText` default to 上一步 (Back), 下一步 (Next), 完成 (Finish) and 关闭 (Close). You cannot go back from the first step. Finishing requires `onFinish` on the last step. Neither `onFinish()` nor `onClose()` advances, resets, hides the wizard or saves data automatically.
- `busy` or `disabled` blocks Back, Next and Finish but never Close. `nextDisabled` blocks only Next and Finish. `error` displays feedback without locking actions. The application controls custom children, validation and asynchronous results.

See the [quick setup walkthrough](/en/guide/installation#weapp-react-wizard) to switch between a form and its instructions without losing the draft.
