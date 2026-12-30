#!/usr/bin/env python3
"""After "gradle assembleRelease": the APKs under their download names, and latest.json, which the installed apps read."""
import hashlib, json, os, pathlib, shutil, sys

here = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
name = os.environ["VERSION_NAME"]
apps = {}
for a in json.loads((here / "apps.json").read_text(encoding="utf-8"))["apps"]:
    src = here / "app/build/outputs/apk" / a["id"] / "release" / ("app-%s-release.apk" % a["id"])      # an unsigned build has another name: stops here
    data = src.read_bytes()
    shutil.copy(src, out / a["file"])
    apps[a["id"]] = {"file": a["file"], "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
(out / "latest.json").write_text(json.dumps({"code": int(os.environ["VERSION_CODE"]), "name": name, "tag": "apk-" + name, "apps": apps}, indent=1))
print("ready:", len(apps), "apps, version", name)
