// Makes "out/Village Life-win32-x64", the folder that runs on Windows 10 and 11. Works on Windows, Mac and Linux.
import { packager } from '@electron/packager';
process.chdir(import.meta.dirname);
const [dir] = await packager({
  dir: '.', out: 'out', overwrite: true, platform: 'win32', arch: 'x64', asar: true, icon: 'icon.ico', executableName: 'VillageLife', appCopyright: 'GRIT Technologies FZE LLC',
  extraResource: ['store/VillageStore.exe'],
  ignore: [/^\/(out|store|node_modules|README\.md|(sync|pack|check|msix)\.mjs|desktop\.js|store\.json|icon\.ico|package-lock\.json)($|\/)/],
  win32metadata: { CompanyName: 'GRIT Technologies FZE LLC', FileDescription: 'Village Life', ProductName: 'Village Life' },
});
console.log(dir);
