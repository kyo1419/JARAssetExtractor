const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const inputPath = process.argv[2];

if (!inputPath) {
    console.log("Usage: node extract_icon.js <file.jar>");
    process.exit(1);
}

if (!fs.existsSync(inputPath)) {
    console.log("File not found.");
    process.exit(1);
}

const zip = new AdmZip(inputPath);
const entries = zip.getEntries();

// Step 1: Find MANIFEST.MF
const manifestEntry = entries.find(e => 
    e.entryName.toUpperCase() === "META-INF/MANIFEST.MF"
);

if (!manifestEntry) {
    console.log("MANIFEST.MF not found.");
    process.exit(1);
}

const manifestContent = manifestEntry.getData().toString();

// Step 2: Extract MIDlet icon path
let iconPath = null;

const lines = manifestContent.split('\n');

for (let line of lines) {
    if (line.startsWith("MIDlet-1:")) {
        const parts = line.split(',');
        if (parts.length >= 2) {
            iconPath = parts[1].trim();
            break;
        }
    }
}

// Fallback: sometimes other MIDlet entries exist
if (!iconPath) {
    for (let line of lines) {
        if (line.startsWith("MIDlet-")) {
            const parts = line.split(',');
            if (parts.length >= 2) {
                iconPath = parts[1].trim();
                break;
            }
        }
    }
}

if (!iconPath) {
    console.log("Icon path not found in MANIFEST.");
    process.exit(1);
}

// Step 3: Normalize path (remove leading slash)
iconPath = iconPath.replace(/^\/+/, '');

const iconEntry = entries.find(e => 
    e.entryName === iconPath
);

if (!iconEntry) {
    console.log("Icon file not found inside JAR:", iconPath);
    process.exit(1);
}

// Step 4: Save icon
const jarName = path.basename(inputPath, ".jar");
const ext = path.extname(iconPath) || ".png";
const outputFile = `${jarName}${ext}`;

fs.writeFileSync(outputFile, iconEntry.getData());

console.log("Icon extracted as:", outputFile);