# Publish to VS Code Marketplace

1. Create/sign in to an Azure DevOps organisation at `dev.azure.com`.
2. Create publisher `sumoward` at `marketplace.visualstudio.com/manage/createpublisher`.
3. Create a Personal Access Token scoped **Marketplace > Manage** across all accessible organisations (keep it private; never commit it).
4. For updates, bump the version in `package.json` and `package-lock.json` (for example, with `npm version <version> --no-git-tag-version`) and update `CHANGELOG.md`.
5. From the repository root, use Node.js 22 (as in CI) and run `npm ci && npm test`.
6. To publish from the command line, run `npx vsce login sumoward` and then `npm run publish`. To upload manually, run `npx vsce package --no-dependencies`, then upload the resulting `.vsix` in the publisher portal.

No fee for Marketplace publishing.
