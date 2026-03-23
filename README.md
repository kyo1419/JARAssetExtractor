# J2ME Retro Archive Asset Extractor

A **batch asset extractor** for J2ME `.jar` games.  
This tool automatically extracts **images, audio, icons, and metadata** from JAR files, organizes them into a structured folder, and generates a **JSON index** for building a retro game archive system.

---

## Features

- Recursively scans folders for all `.jar` files  
- Extracts:
  - Images (`.png`, `.gif`, `.jpg`, `.bmp`)  
  - Audio (`.mid`, `.midi`, `.wav`, `.mp3`, `.amr`)  
  - Metadata from `MANIFEST.MF`  
  - Icons (optional `/Icons` folder)  
- Saves assets in structured output:

/Extracted//
metadata.json
/images/
/audio/
/Icons/ (optional)

- Generates a **global JSON index** of all extracted games  
- Designed for batch processing and large archives  

---

## Requirements

- Node.js (v14+ recommended)  
- `npm` package manager  

### Install Dependencies

```bash
npm install adm-zip


⸻

Usage

node extract_j2me_assets_batch.js "<path-to-root-folder>"

	•	<path-to-root-folder>: The root folder containing .jar files
	•	The script recursively scans subfolders

Example

Input folder structure:

/Games
  /Action/game1.jar
  /Racing/game2.jar

Output:

/Games/Action/Extracted/game1/
    metadata.json
    /images/
    /audio/
    /Icons/
/Games/Racing/Extracted/game2/
    metadata.json
    /images/
    /audio/
    /Icons/


⸻

JSON Index (Optional)

After extraction, a archive_index.json can be generated to catalog all games with:

{
  "Action/game1.jar": {
    "name": "Bounce",
    "vendor": "Nokia",
    "version": "1.0",
    "images": 12,
    "audio": 4,
    "icon": "Extracted/Icons/game1.png"
  }
}

This index is useful for building searchable retro archives or frontend catalogs.

⸻

Next Steps / Future Enhancements
	•	Support additional formats: Symbian .sis, ELF, APK
	•	Sprite sheet detection and auto-slicing
	•	Duplicate detection and version control using SHA256 hashes
	•	Web frontend to preview images, play audio, and launch JAR in an emulator
	•	Automatic folder watcher for continuous asset extraction