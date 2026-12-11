# FoundSM site rules

The homepage is the design reference for the whole site. Section colors, eyebrow color, type scale, section padding, the eyebrow-to-headline gap, buttons, and cards follow the homepage. When another page differs, change that page to match the homepage.

Section fields use the global tokens in `src/styles/global.css`:

- Green: `--section-green` (`#eef1ec`), the homepage paper tint.
- Gray: `--section-gray` (`#f2f3f2`).
- Black: `--section-ink` (`#231f20`).

Every eyebrow uses one token, `--eyebrow` (`#8DC63F`), on every background. Do not switch the color for light, gray, green, or black sections.

Every section has one eyebrow above its main heading (hero and closing callout excepted pending Megan's call). Card titles, sub-headings, and other headlines inside a section do not get their own eyebrows. Do not add eyebrow copy until Megan approves it. The shared card grid and feature tabs can render an eyebrow when one is supplied.
