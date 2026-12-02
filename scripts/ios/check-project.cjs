const fs = require('node:fs');
const assert = require('node:assert/strict');
const sharp = require('sharp');
(async () => {
  const config = fs.readFileSync('capacitor.config.ts','utf8');
  const configGenerated = JSON.parse(fs.readFileSync('ios/App/App/capacitor.config.json','utf8'));
  const project = fs.readFileSync('ios/App/App.xcodeproj/project.pbxproj','utf8');
  const info = fs.readFileSync('ios/App/App/Info.plist','utf8');
  assert(config.includes('com.alfallonutrition.app'));
  assert.equal(configGenerated.appId,'com.alfallonutrition.app');
  assert.equal(configGenerated.server.url,'https://al-fallo-app.vercel.app/cliente/login');
  assert.equal(configGenerated.ios.backgroundColor,'#241428');
  assert(project.includes('DEVELOPMENT_TEAM = 637572H8CD;'));
  assert(project.includes('TARGETED_DEVICE_FAMILY = "1";'));
  assert(info.includes('NSCameraUsageDescription'));
  assert(info.includes('NSPhotoLibraryUsageDescription'));
  assert(fs.readFileSync('ios/App/App/public/index.html','utf8').includes('Sin conexión'));
  for(const [file,size] of [
    ['assets/icon.png',1024],
    ['assets/splash.png',2732],
    ['ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',1024],
  ]) {
    const meta = await sharp(file).metadata();
    assert.equal(meta.width,size,file);
    assert.equal(meta.height,size,file);
  }
  const p = require('../../package.json');
  for(const n of ['@capacitor/core','@capacitor/ios','@capacitor/app','@capacitor/filesystem','@capacitor/share','@capacitor/status-bar','@capacitor/haptics']) {
    assert(p.dependencies[n],n);
  }
  console.log('iOS project validated: identity, Apple team, icons, splash, offline shell, plugins and entry URL.');
})().catch(err=>{console.error(err);process.exitCode=1;});
