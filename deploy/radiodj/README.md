# RadioDJ → website

Without RadioDJ the site already shows the current track and history from the SonicPanel stream metadata. Connecting RadioDJ adds:

- clean artist / title / album for the current track, and **its album cover from RadioDJ**
- **Up next**: the next 3 tracks in RadioDJ's queue, on the home page
- **New in the library**: the newest songs added to RadioDJ
- every track is logged on the site's **Playlist** page (this also works without RadioDJ)

## 1. Server: set a token

Add a random token to the server's `.env`, then restart the app:

```bash
echo "RADIODJ_TOKEN=$(openssl rand -hex 24)" >> .env
docker compose up -d app        # or: pm2 restart radio-site
grep RADIODJ_TOKEN .env          # copy this value for step 2
```

## 2a. RadioDJ PC: sync script (recommended)

The script reads RadioDJ's MySQL/MariaDB database (the one RadioDJ itself uses), so it sees the queue and the library as well as the current track.

1. Copy `radiodj-sync.ps1` to the RadioDJ PC, e.g. `C:\RadioDJ-Sync\radiodj-sync.ps1`.
2. Test it in PowerShell:

   ```powershell
   cd C:\RadioDJ-Sync
   powershell -ExecutionPolicy Bypass -File .\radiodj-sync.ps1 -Token "PASTE_TOKEN" -DbUser "root" -DbPassword "YOUR_MYSQL_PASSWORD"
   ```

   The database name, user and password are the ones in RadioDJ → Options → Database. Other options:
   - `-DbName radiodj`
   - `-MySql "C:\Program Files\MariaDB 10.6\bin\mysql.exe"`: the script also searches the usual MariaDB/MySQL folders.
   - `-CoverDir "C:\RadioDJv2\AlbumArt"`: the folder RadioDJ saves album art in.
   - `-IntervalSeconds 10`
   - `-UpNextCount 3`

   No warnings printed means it works. Within ~10 s the site shows the track.
3. Start it automatically: Task Scheduler → *Create Task* → trigger *At log on* → action *Start a program*:
   - Program: `powershell.exe`
   - Arguments: `-WindowStyle Hidden -ExecutionPolicy Bypass -File C:\RadioDJ-Sync\radiodj-sync.ps1 -Token "PASTE_TOKEN" -DbPassword "YOUR_MYSQL_PASSWORD"`

## 2b. Alternative: RadioDJ "Now Playing Info" plugin (current track only)

No script needed, but this sends only the current track: no cover, queue or new songs. In RadioDJ → Plugins → *Now Playing Info* → *Web Export*, enable an HTTP GET request with this URL:

```
https://radio-atlantis.nl/api/ingest/radiodj?token=PASTE_TOKEN&artist=$artist$&title=$title$&album=$album$
```

## How it behaves

- RadioDJ data wins over the stream metadata for as long as RadioDJ keeps pushing. After 90 s without a push, the site falls back to SonicPanel.
- Only music is shown (RadioDJ `song_type = 0`). Jingles, sweepers and ads are skipped.
- Missing covers are still looked up via iTunes (`COVER_LOOKUP`).
- Artist and title come straight from RadioDJ's track tags. If the site shows something like "Roy Otters 06-… - 0006 Song - Artist", fix the tags in RadioDJ's track editor.
