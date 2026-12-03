#!/usr/bin/env python3
"""Capture actual iOS UI with XCUITest; only the isolated App Review account.
Requires Xcode, a booted iPhone simulator, and the compiled App.app.
All credentials and runner build products stay in a private temporary directory.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import shutil
import struct
import subprocess
import tempfile
from datetime import datetime, timezone

REPO = Path(__file__).resolve().parents[2]
NAMES = {"01-Inicio", "02-Mi-plan", "03-Plan-detalle", "04-Progreso", "05-Comunidad", "06-Recetas"}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--udid", required=True, help="Booted iPhone simulator UUID")
parser.add_argument("--app-bundle", type=Path, required=True, help="Compiled simulator App.app")
parser.add_argument("--output", type=Path, required=True, help="Directory for PNG files and manifest")
args = parser.parse_args()
env = os.environ.copy()
env.setdefault("DEVELOPER_DIR", "/Applications/Xcode.app/Contents/Developer")
credential_file = REPO / ".app-review-demo-credentials.json"
credential = json.loads(credential_file.read_text())
if credential.get("email") != "apple-review-al-fallo@example.invalid":
    raise SystemExit("Refusing to use a non-review account")
with (args.app_bundle / "Info.plist").open("rb") as f:
    app_info = plistlib.load(f)
if app_info.get("CFBundleIdentifier") != "com.alfallonutrition.app":
    raise SystemExit("Incorrect application bundle")
devices = json.loads(subprocess.check_output(["xcrun", "simctl", "list", "devices", "booted", "--json"], env=env))
matches = [(runtime, d) for runtime, entries in devices["devices"].items() for d in entries if d["udid"] == args.udid]
if len(matches) != 1:
    raise SystemExit("The selected simulator must already be booted")
runtime, device = matches[0]
with tempfile.TemporaryDirectory(prefix="alfallo-native-review-") as directory:
    work = Path(directory)
    source = work / "source"
    shutil.copytree(REPO / "scripts/app-review/native", source)
    shutil.copyfile(credential_file, source / "demo.json")
    (source / "demo.json").chmod(0o600)
    derived = work / "derived"
    result = work / "capture.xcresult"
    log = work / "capture.log"
    runner_id = None
    try:
        subprocess.run(["xcrun", "simctl", "install", args.udid, str(args.app_bundle.resolve())], env=env, check=True)
        command = ["xcodebuild", "test", "-project", str(source / "NativeReview.xcodeproj"),
                   "-scheme", "NativeReview", "-destination", "platform=iOS Simulator,id=" + args.udid,
                   "-derivedDataPath", str(derived), "-parallel-testing-enabled", "NO",
                   "-resultBundlePath", str(result)]
        with log.open("wb") as stream:
            completed = subprocess.run(command, env=env, stdout=stream, stderr=subprocess.STDOUT)
        runner_info = derived / "Build/Products/Debug-iphonesimulator/NativeReview-Runner.app/Info.plist"
        if runner_info.exists():
            with runner_info.open("rb") as f:
                runner_id = plistlib.load(f).get("CFBundleIdentifier")
        if completed.returncode:
            safe_log = log.read_text(errors="replace").replace(credential["password"], "[REDACTED]")
            safe_log = "\n".join(line for line in safe_log.splitlines() if "Type '" not in line)
            print("\n".join(safe_log.splitlines()[-35:]))
            raise SystemExit("Native capture failed; no screenshots published")
        exported = work / "exported"
        subprocess.run(["xcrun", "xcresulttool", "export", "attachments", "--path", str(result),
                        "--output-path", str(exported)], env=env, check=True, stdout=subprocess.DEVNULL)
        selected = {}
        for test in json.loads((exported / "manifest.json").read_text()):
            for attachment in test["attachments"]:
                name = attachment["suggestedHumanReadableName"].split("_0_")[0]
                if name in NAMES and not attachment["isAssociatedWithFailure"]:
                    selected[name] = exported / attachment["exportedFileName"]
        if set(selected) != NAMES:
            raise SystemExit("Incomplete native screenshots; nothing copied")
        args.output.mkdir(parents=True, exist_ok=True)
        files = []
        for name, path in sorted(selected.items()):
            data = path.read_bytes()
            if data[:8] != b"\x89PNG\r\n\x1a\n":
                raise SystemExit("Invalid screenshot")
            width, height = struct.unpack(">II", data[16:24])
            if (width, height) not in {(1320,2868), (1206,2622)}:
                raise SystemExit("Unexpected iPhone screenshot size")
            target = args.output / (name + ".png")
            target.write_bytes(data)
            files.append({"file": target.name, "width": width, "height": height,
                          "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
        manifest = {"source": "XCUITest screenshots of compiled iOS app; no image editing",
                    "appBundle": app_info["CFBundleIdentifier"],
                    "appVersion": app_info["CFBundleShortVersionString"], "appBuild": app_info["CFBundleVersion"],
                    "device": device["name"], "runtime": runtime,
                    "capturedAt": datetime.now(timezone.utc).isoformat(),
                    "data": "Isolated synthetic App Review account only", "files": files}
        (args.output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
        print(f"Native iPhone screenshots ready: {len(files)} in {args.output.resolve()}")
    finally:
        if runner_id and runner_id.startswith("com.alfallonutrition.reviewtests"):
            subprocess.run(["xcrun", "simctl", "uninstall", args.udid, runner_id], env=env,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
