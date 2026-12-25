# Install

World Clock requires VS Code 1.85 or later.

## From the Marketplace

Install [World Clock by sumoward](https://marketplace.visualstudio.com/items?itemName=sumoward.world-clock) from the Extensions view, or run `code --install-extension sumoward.world-clock`.

## Build and install a local VSIX

1. From the repository root, use Node.js 22 (the version used in CI) and run `npm ci && npm run package`.
2. In the Extensions view, choose **… → Install from VSIX…** and select `world-clock-1.0.0.vsix`, or run `code --install-extension world-clock-1.0.0.vsix`.
