const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const inputDir = process.argv[2];

if (!inputDir) {
    console.log("Usage: node extract_j2me_assets.js <directory>");
    process.exit(1);
}

if (!fs.existsSync(inputDir)) {
    console.log("Directory not found.");
    process.exit(1);
}

// Supported asset types
const IMAGE_EXT = /\.(png|gif|jpg|jpeg|bmp)$/i;
const AUDIO_EXT = /\.(mid|midi|wav|mp3|amr)$/i;

// Recursively find all JAR files
function getJarFiles(dir) {
    let results = [];
    const list = fs.readdirSync(dir);

    list.forEach(file => {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);

        if (stat && stat.isDirectory()) {
            results = results.concat(getJarFiles(fullPath));
        } else if (file.toLowerCase().endsWith('.jar')) {
            results.push(fullPath);
        }
    });

    return results;
}

// Parse MANIFEST.MF into object
function parseManifest(content) {
    const lines = content.split('\n');
    const data = {};

    let currentKey = null;

    for (let line of lines) {
        // Handle line continuation
        if (line.startsWith(' ') && currentKey) {
            data[currentKey] += line.trim();
            continue;
        }

        const idx = line.indexOf(':');
        if (idx !== -1) {
            const key = line.substring(0, idx).trim();
            const value = line.substring(idx + 1).trim();

            data[key] = value;
            currentKey = key;
        }
    }

    return data;
}

// Extract assets from one JAR
function extractAssets(jarPath) {
    try {
        const zip = new AdmZip(jarPath);
        const entries = zip.getEntries();

        const jarDir = path.dirname(jarPath);
        const jarName = path.basename(jarPath, ".jar");

        const baseOutput = path.join(jarDir, "Extracted", jarName);
        const imgDir = path.join(baseOutput, "images");
        const audioDir = path.join(baseOutput, "audio");

        // Create directories
        [baseOutput, imgDir, audioDir].forEach(dir => {
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        });

        let metadata = {};
        let imageCount = 0;
        let audioCount = 0;

        // STEP 1: Extract manifest
        const manifestEntry = entries.find(e =>
            e.entryName.toUpperCase() === "META-INF/MANIFEST.MF"
        );

        if (manifestEntry) {
            const content = manifestEntry.getData().toString();
            metadata = parseManifest(content);

            fs.writeFileSync(
                path.join(baseOutput, "metadata.json"),
                JSON.stringify(metadata, null, 2)
            );
        }

        // STEP 2: Extract assets
        entries.forEach(entry => {
            const name = entry.entryName;

            if (IMAGE_EXT.test(name)) {
                const fileName = path.basename(name);
                const outPath = path.join(imgDir, fileName);

                fs.writeFileSync(outPath, entry.getData());
                imageCount++;
            }

            if (AUDIO_EXT.test(name)) {
                const fileName = path.basename(name);
                const outPath = path.join(audioDir, fileName);

                fs.writeFileSync(outPath, entry.getData());
                audioCount++;
            }
        });

        return {
            jar: jarPath,
            images: imageCount,
            audio: audioCount,
            hasMetadata: Object.keys(metadata).length > 0
        };

    } catch (err) {
        console.log("Error:", jarPath);
        return null;
    }
}

// MAIN
const jarFiles = getJarFiles(inputDir);

console.log(`Found ${jarFiles.length} JAR files...\n`);

let totalImages = 0;
let totalAudio = 0;

jarFiles.forEach(jar => {
    const result = extractAssets(jar);

    if (result) {
        console.log(`✔ ${jar}`);
        console.log(`   Images: ${result.images}, Audio: ${result.audio}, Metadata: ${result.hasMetadata}`);

        totalImages += result.images;
        totalAudio += result.audio;
    } else {
        console.log(`✖ ${jar}`);
    }
});

console.log("\n==== SUMMARY ====");
console.log(`Total Images: ${totalImages}`);
console.log(`Total Audio: ${totalAudio}`);