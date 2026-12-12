const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withShortAndroidPaths(config) {
  return withAppBuildGradle(config, (mod) => {
    const gradle = mod.modResults;
    const anchor = /^(\s*)defaultConfig\s*\{/m;
    if (gradle.contents.includes('-DCMAKE_OBJECT_PATH_MAX=250')) return mod;
    if (gradle.language !== 'groovy' || !anchor.test(gradle.contents)) {
      throw new Error('Cannot locate Android defaultConfig for CMake path shortening');
    }
    // Hash long object paths before Windows Ninja reaches MAX_PATH.
    gradle.contents = gradle.contents.replace(anchor, `$&
$1    if (System.getProperty('os.name').startsWith('Windows')) {
$1        externalNativeBuild {
$1            cmake { arguments '-DCMAKE_OBJECT_PATH_MAX=250' }
$1        }
$1    }`);
    return mod;
  });
};
