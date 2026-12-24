# Publish to VS Code Marketplace
Brian-only steps:
1. Create/sign in to Azure DevOps organisation at dev.azure.com (Microsoft account).
2. Create publisher `sumoward` at marketplace.visualstudio.com/manage/createpublisher (name Brian Ward, email brian.g.ward@gmail.com).
3. In Azure DevOps, create a Personal Access Token scoped Marketplace > Manage, organisation "All accessible organizations". Keep it private; never commit it.
4. `npx vsce login sumoward` (paste PAT), then `npm run publish`. Or upload `world-clock-1.0.0.vsix` manually in the publisher portal.
5. Updates: bump version in package.json + CHANGELOG, `npm test`, `npm run publish`.
No fee for Marketplace publishing.
