#!/usr/bin/env python3
"""Bundle two licensed, representative actual horn recordings; no shared files modified."""
import array, math, pathlib, subprocess, tempfile, urllib.request, wave
root=pathlib.Path(__file__).resolve().parent
out=root/"sounds"/"horns"
out.mkdir(parents=True,exist_ok=True)
sources={"steam":"https://upload.wikimedia.org/wikipedia/commons/5/51/WWS_SteamWhistle.ogg","modern":"https://upload.wikimedia.org/wikipedia/commons/7/7a/WWS_Signalhorntrainhorn.ogg"}
for name,url in sources.items():
    with tempfile.TemporaryDirectory() as tmp:
        src=pathlib.Path(tmp)/"original.ogg"
        dst=pathlib.Path(tmp)/"decoded.wav"
        with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"NoamsLittleRailway/2.0.1 (educational sound archive; github.com/chishaw/ambient-display)"}),timeout=30) as r:
            src.write_bytes(r.read(5*1024*1024))
        subprocess.run(["ffmpeg","-nostdin","-y","-v","error","-i",str(src),"-ac","1","-ar","24000","-c:a","pcm_s16le",str(dst)],check=True)
        with wave.open(str(dst),"rb") as f:
            samples=array.array("h",f.readframes(f.getnframes()))
        # Find audible onset using 50 ms RMS, relative to loudest window.
        levels=[math.sqrt(sum(x*x for x in samples[i:i+1200])/max(1,len(samples[i:i+1200]))) for i in range(0,len(samples),1200)]
        loud=max(levels)
        assert loud>100
        start=max(0,next(i for i,v in enumerate(levels) if v>=max(100,loud*.18))*1200-480)
        clip=samples[start:start+96000]
        assert len(clip)>=12000 and max(abs(x) for x in clip)>100
        gain=min(4, .72*32767/max(abs(x) for x in clip))
        for i in range(len(clip)):
            edge=min(1,i/240,(len(clip)-1-i)/480)
            clip[i]=round(clip[i]*gain*edge)
        with wave.open(str(out/(name+".wav")),"wb") as f:
            f.setnchannels(1);f.setsampwidth(2);f.setframerate(24000);f.writeframes(clip.tobytes())
        print(name,"trimmed",start/24000,"seconds; duration",len(clip)/24000)
