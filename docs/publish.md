# Publish to VS Code Marketplace

1. Create/sign in to an Azure DevOps organisation at `dev.azure.com`.
2. Create publisher `sumoward` at `marketplace.visualstudio.com/manage/createpublisher`.
3. Create a Personal Access Token scoped **Marketplace > Manage** across all accessible organisations (keep it private; never commit it).
4. Run `npx vsce login sumoward`, then `npm run publish` — or upload the generated `.vsix` manually in the publisher portal.
5. For updates: bump `version` in `package.json` and `CHANGELOG.md`, run `npm test`, then `npm run publish`.

No fee for Marketplace publishing.
