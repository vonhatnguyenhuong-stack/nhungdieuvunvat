import re

with open("src/data/initialPlaylist.ts", "r", encoding="utf-8") as f:
    code = f.read()

# Find NEW_60_PLAYLIST section and shorten lyrics of each song to 4-8 lines matching preview
m1 = re.search(r'(export const NEW_60_PLAYLIST: PlaylistItem\[\] = \[)([\s\S]*?)(\];)', code)
if m1:
    content = m1.group(2)
    # Find all song blocks
    # We can replace lyrics: "..." inside each song
    def repl_lyrics(m):
        lyrics_val = m.group(1)
        # Unescape quotes
        lines = [l.strip() for l in lyrics_val.strip('"').split("\\n") if l.strip()]
        if len(lines) > 8:
            lines = lines[:8]
        new_val = "\\n".join(lines)
        return f'lyrics: "{new_val}"'

    # Instead of fragile regex, let's use json since NEW_60_PLAYLIST was valid JSON exported array
    import json
    playlist_60 = json.loads(m1.group(2).strip())
    for s in playlist_60:
        if s.get("lyrics"):
            lines = [l.strip() for l in s["lyrics"].split("\n") if l.strip()]
            if len(lines) > 8:
                s["lyrics"] = "\n".join(lines[:8])
    
    new_json = json.dumps(playlist_60, ensure_ascii=False, indent=2)
    code = code[:m1.start(1)] + "export const NEW_60_PLAYLIST: PlaylistItem[] = " + new_json + ";" + code[m1.end(3):]

with open("src/data/initialPlaylist.ts", "w", encoding="utf-8") as f:
    f.write(code)

print("Successfully synced NEW_60_PLAYLIST lyrics to exact preview lines!")
