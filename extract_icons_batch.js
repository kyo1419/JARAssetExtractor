const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const inputDir = process.argv[2];

if (!inputDir) {
    console.log("Usage: node extract_icons_batch.js <directory>");
    process.exit(1);
}

if (!fs.existsSync(inputDir)) {
    console.log("Directory not found.");
    process.exit(1);
}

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

// Extract icon from a single JAR
function extractIcon(jarPath) {
    try {
        const zip = new AdmZip(jarPath);
        const entries = zip.getEntries();

        let iconPath = null;

        // STEP 1: Try MANIFEST.MF
        const manifestEntry = entries.find(e =>
            e.entryName.toUpperCase() === "META-INF/MANIFEST.MF"
        );

        if (manifestEntry) {
            const manifest = manifestEntry.getData().toString();
            const lines = manifest.split('\n');

            for (let line of lines) {
                if (line.startsWith("MIDlet-")) {
                    const parts = line.split(',');
                    if (parts.length >= 2) {
                        iconPath = parts[1].trim().replace(/^\/+/, '');
                        break;
                    }
                }
            }
        }

        let iconEntry = null;

        // STEP 2: Use manifest result
        if (iconPath) {
            iconEntry = entries.find(e => e.entryName === iconPath);
        }

        // STEP 3: Fallback heuristic
        if (!iconEntry) {
            const imageEntries = entries.filter(e =>
                /\.(png|gif|jpg|jpeg)$/i.test(e.entryName)
            );

            if (imageEntries.length === 0) return null;

            imageEntries.sort((a, b) => {
                const score = entry => {
                    let s = 0;
                    const name = entry.entryName.toLowerCase();

                    if (name.includes('icon')) s += 5;
                    if (name.includes('logo')) s += 3;

                    const size = entry.header.size;
                    s += Math.min(size / 1024, 10);

                    return s;
                };

                return score(b) - score(a);
            });

            iconEntry = imageEntries[0];
        }

        if (!iconEntry) return null;

        // ✅ Create Icons folder inside the JAR's directory
        const jarDir = path.dirname(jarPath);
        const outputDir = path.join(jarDir, "Icons");

        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir);
        }

        // Save icon
        const jarName = path.basename(jarPath, ".jar");
        const ext = path.extname(iconEntry.entryName) || ".png";
        const outputPath = path.join(outputDir, `${jarName}${ext}`);

        fs.writeFileSync(outputPath, iconEntry.getData());

        return outputPath;

    } catch (err) {
        console.log("Error processing:", jarPath);
        return null;
    }
}

// MAIN
const jarFiles = getJarFiles(inputDir);

console.log(`Found ${jarFiles.length} JAR files...\n`);

let success = 0;

jarFiles.forEach(jar => {
    const result = extractIcon(jar);

    if (result) {
        console.log("✔", jar, "→", result);
        success++;
    } else {
        console.log("✖", jar, "(no icon found)");
    }
});

console.log(`\nDone. Extracted ${success}/${jarFiles.length} icons.`);