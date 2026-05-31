/**
 * Downloads the prebuilt better-sqlite3 binary compiled for the installed
 * Electron version. Runs automatically after npm install via postinstall.
 * Falls back silently if the binary is already present.
 */
const { execSync } = require('child_process')
const path = require('path')
const fs = require('fs')

const root = path.join(__dirname, '..')

// Already built — skip
const builtPath = path.join(root, 'node_modules', 'better-sqlite3', 'build', 'Release', 'better_sqlite3.node')
if (fs.existsSync(builtPath)) {
  console.log('better-sqlite3: prebuilt binary already present, skipping.')
  process.exit(0)
}

let electronVersion
try {
  electronVersion = require(path.join(root, 'node_modules', 'electron', 'package.json')).version
} catch {
  console.warn('better-sqlite3 rebuild: electron not found, skipping.')
  process.exit(0)
}

const prebuildInstall = path.join(root, 'node_modules', 'prebuild-install', 'bin.js')
if (!fs.existsSync(prebuildInstall)) {
  console.warn('better-sqlite3 rebuild: prebuild-install not found, skipping.')
  process.exit(0)
}

const sqliteDir = path.join(root, 'node_modules', 'better-sqlite3')
console.log(`better-sqlite3: downloading prebuilt binary for Electron ${electronVersion}...`)

try {
  process.chdir(sqliteDir)
  execSync(
    `node "${prebuildInstall}" --target ${electronVersion} --runtime electron --arch x64`,
    { stdio: 'inherit' }
  )
  console.log('better-sqlite3: prebuilt binary installed.')
} catch (e) {
  console.warn('better-sqlite3 rebuild: failed to download prebuilt binary. You may need to run npm run rebuild-native manually.')
}
