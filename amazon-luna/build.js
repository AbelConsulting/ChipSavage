const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const outputDir = path.join(__dirname, 'build');
const clientDir = path.join(__dirname, 'client');
const controllerUrl = process.env.LUNA_CONTROLLER_WS_URL || '';

if (controllerUrl && !/^wss:\/\/[^/]+(?:\/.*)?$/i.test(controllerUrl)) {
    throw new Error('LUNA_CONTROLLER_WS_URL must be a secure WebSocket URL (wss://...).');
}

function copyRecursive(source, destination) {
    const stat = fs.statSync(source);

    if (stat.isDirectory()) {
        fs.mkdirSync(destination, { recursive: true });
        for (const entry of fs.readdirSync(source)) {
            copyRecursive(path.join(source, entry), path.join(destination, entry));
        }
        return;
    }

    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
}

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });

for (const entry of ['index.html', 'privacy.html', 'terms.html', 'assets', 'js']) {
    copyRecursive(path.join(rootDir, entry), path.join(outputDir, entry));
}

const lunaOutputDir = path.join(outputDir, 'luna');
fs.mkdirSync(lunaOutputDir, { recursive: true });
for (const entry of ['controller.js', 'controller.css', 'host.js', 'host.css']) {
    copyRecursive(path.join(clientDir, entry), path.join(lunaOutputDir, entry));
}
fs.writeFileSync(
    path.join(lunaOutputDir, 'controller-config.js'),
    `window.CHIP_SAVAGE_CONTROLLER_WS_URL = ${JSON.stringify(controllerUrl)};\n`
);

const gameIndexPath = path.join(outputDir, 'index.html');
const gameIndex = fs.readFileSync(gameIndexPath, 'utf8');
if (!gameIndex.includes('</body>')) {
    throw new Error('Could not inject the Luna phone-controller host into index.html.');
}
fs.writeFileSync(
    gameIndexPath,
    gameIndex.replace(
        '</body>',
        '    <script src="luna/controller-config.js"></script>\n    <script src="luna/host.js"></script>\n</body>'
    )
);
fs.copyFileSync(path.join(clientDir, 'controller.html'), path.join(outputDir, 'controller.html'));
