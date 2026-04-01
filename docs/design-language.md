# Framekeep Design Language

## Tone

- precise
- calm
- serious
- technical
- minimal, not decorative

## Palette

- background: warm paper
- surfaces: ivory and chalk
- ink: graphite
- muted text: stone
- structural accent: cool steel
- signal accent: restrained vermilion

## Typography

- UI and body: one clean sans-serif with compact rhythm
- data and evidence: monospace only where operators need exactness
- no serif headings in the operator surfaces

## Layout Rules

- prefer lines and dividers over floating card stacks
- use lower radii and tighter corners than the current shell
- keep whitespace generous but disciplined
- let the viewport or data earn the darkest values
- keep accent usage sparse and meaningful
- favor ruled sections and row groups over nested card grids

## Anti-Goals

- no generic dark glass
- no nested cards on cards
- no purple gradients
- no over-rounded pills everywhere
- no decorative motion that competes with the inspection task
- no framework migration just to restyle the shell

## Implementation Notes

- Keep the browser apps on `Vite + TypeScript + vanilla DOM`
- Share palette, spacing, border, and typography tokens between the demo and review apps
- Generated static operator surfaces should reuse the same warm-paper, steel-blue, vermilion language
- Use steel blue for structural actions and focus states
- Use vermilion for capture and high-signal emphasis
- Keep the three.js viewport dark; keep surrounding operator chrome light and quiet
