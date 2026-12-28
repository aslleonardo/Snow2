import fs from 'fs';
import path from 'path';

const root = process.cwd();
const androidDir = path.join(root, 'android');

if (!fs.existsSync(androidDir)) {
  console.error('android/ directory does not exist. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Configure AndroidManifest.xml for landscape 3D WebGL gameplay
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  if (!manifest.includes('android:screenOrientation=')) {
    manifest = manifest.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"',
    );
  }

  if (!manifest.includes('android:hardwareAccelerated=')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:hardwareAccelerated="true"',
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Updated AndroidManifest.xml (sensorLandscape + hardwareAccelerated).');
}

// 2. Apply auto-incrementing versionCode from CI run number when available
const gradlePath = path.join(androidDir, 'app', 'build.gradle');
const runNumber = Number.parseInt(process.env.GITHUB_RUN_NUMBER ?? '', 10);
if (fs.existsSync(gradlePath) && Number.isFinite(runNumber) && runNumber > 0) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${runNumber}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "1.0.${runNumber}"`);
  fs.writeFileSync(gradlePath, gradle, 'utf8');
  console.log(`Updated build.gradle version to 1.0.${runNumber} (code ${runNumber}).`);
}

// 3. Copy Pinecrest Plow PNG icons into Android mipmap launcher folders
const icon512 = path.join(root, 'public', 'pwa-512x512.png');
const icon192 = path.join(root, 'public', 'pwa-192x192.png');
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');

if (fs.existsSync(resDir) && (fs.existsSync(icon512) || fs.existsSync(icon192))) {
  const targets = [
    { dir: 'mipmap-mdpi', src: icon192 },
    { dir: 'mipmap-hdpi', src: icon192 },
    { dir: 'mipmap-xhdpi', src: icon192 },
    { dir: 'mipmap-xxhdpi', src: icon512 },
    { dir: 'mipmap-xxxhdpi', src: icon512 },
  ];

  let copied = 0;
  for (const t of targets) {
    const src = fs.existsSync(t.src) ? t.src : fs.existsSync(icon512) ? icon512 : icon192;
    const outDir = path.join(resDir, t.dir);
    if (!fs.existsSync(outDir)) continue;
    for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      fs.copyFileSync(src, path.join(outDir, fileName));
      copied++;
    }
  }
  console.log(`Copied Pinecrest Plow launcher icons (${copied} files).`);
}

// 4. Match adaptive icon background color to Pinecrest Plow navy theme
const bgXmlPath = path.join(resDir, 'values', 'ic_launcher_background.xml');
if (fs.existsSync(bgXmlPath)) {
  const bgXml = fs.readFileSync(bgXmlPath, 'utf8');
  const nextBgXml = bgXml.replace(/#FFFFFF/gi, '#162230');
  fs.writeFileSync(bgXmlPath, nextBgXml, 'utf8');
  console.log('Updated ic_launcher_background.xml to #162230.');
}
