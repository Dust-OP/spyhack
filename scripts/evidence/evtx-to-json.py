"""Reads program starts and logins from the normal-activity logs, without unpacking them to disk.
Run with: pip install evtx && python -I evtx-to-json.py <logs.tgz> <out.jsonl>"""
import io, json, sys, tarfile
from evtx import PyEvtxParser

src, out = sys.argv[1:3]
with open(out, "w") as w, tarfile.open(src, "r:gz") as tar:
    for member in tar:
        name = member.name.split("/")[-1]
        sysmon = name == "Microsoft-Windows-Sysmon%4Operational.evtx"
        if not sysmon and name != "Security.evtx":
            continue
        for record in PyEvtxParser(io.BytesIO(tar.extractfile(member).read())).records_json():
            event = json.loads(record["data"])["Event"]
            system = event["System"]
            code = system["EventID"]
            code = code["#text"] if isinstance(code, dict) else code
            if code in ((1,) if sysmon else (4688, 4624, 4625)):
                row = {k: v for k, v in (event.get("EventData") or {}).items() if k != "#attributes"}
                row.update(EventID=code, Channel=system["Channel"], Hostname=system["Computer"])
                row["@timestamp"] = record["timestamp"].replace(" ", "T")[:23] + "Z"
                w.write(json.dumps(row) + "\n")
