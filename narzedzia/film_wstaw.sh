# film_wstaw.sh <plik źródłowy> <szczur|golebie|stres>: zmniejsza film i robi okładkę (klatki kluczowe na początkach scen)
set -e; R=$(cd "$(dirname "$0")/.." && pwd); F=$R/filmy; J=$R/tresci/filmy.json
P=$(python3 -c "import json;print(json.load(open('$J'))['$2']['plakat'])")
K=$(python3 -c "import json;print(','.join(str(s['koniec']) for s in json.load(open('$J'))['$2']['sceny'][:-1]))")
ffmpeg -v error -y -i "$1" -vf "hqdn3d=3:2:6:6,scale=1280:720:flags=lanczos,fps=30" -c:v libx264 -preset slow -crf 27 -tune animation -g 300 -force_key_frames $K -pix_fmt yuv420p -c:a aac -b:a 96k -ac 2 -movflags +faststart -map_metadata -1 $F/$2.mp4
ffmpeg -v error -y -ss $P -i $F/$2.mp4 -frames:v 1 -q:v 4 $F/$2.jpg
ls -l $F/$2.mp4; ffprobe -v error -show_entries format=duration -of csv=p=0 $F/$2.mp4
