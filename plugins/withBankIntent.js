const { IOSConfig, withXcodeProject } = require('expo/config-plugins');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');

module.exports = function withBankIntent(config) {
  return withXcodeProject(config, async (mod) => {
    const { projectRoot, platformProjectRoot, projectName } = mod.modRequest;
    const filename = 'BankMessageIntent.swift';
    // Shortcuts indexes the app target, not the Expo module's static library.
    const destination = path.join(platformProjectRoot, projectName, filename);
    await mkdir(path.dirname(destination), { recursive: true });
    const source = await readFile(path.join(projectRoot, 'modules/mew-inbox', filename));
    await writeFile(destination, source);
    IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
      filepath: `${projectName}/${filename}`,
      groupName: projectName,
      project: mod.modResults,
    });
    return mod;
  });
};
