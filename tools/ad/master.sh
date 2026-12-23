G=$(ffmpeg -i snd/mix_raw.wav -af ebur128 -f null - 2>&1 | grep -E " I:" | tail -1 | awk '{print -13.6-$2}')
ffmpeg -y -loglevel error -i snd/mix_raw.wav -af "volume=${G}dB,alimiter=limit=0.86:attack=3:release=60:level=false" -ar 48000 -c:a pcm_s16le snd/mix.wav; echo gain $G; ffmpeg -i snd/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|LRA:|Peak:"
