"""Reads every recording in EVTX-ATTACK-SAMPLES: one JSON line per file, with its program starts and logins.
Run with: pip install evtx && python -I attack-samples-to-json.py <samples.tar.gz> <out.jsonl>"""
import io, json, sys, tarfile
from evtx import PyEvtxParser

src, out = sys.argv[1:3]
with open(out, "w") as w, tarfile.open(src, "r:gz") as tar:
    for member in tar:
        if not member.name.endswith(".evtx"):
            continue
        rows = []
        try:
            for record in PyEvtxParser(io.BytesIO(tar.extractfile(member).read())).records_json():
                event = json.loads(record["data"])["Event"]
                system = event["System"]
                code = system["EventID"]
                code = code["#text"] if isinstance(code, dict) else code
                sysmon = "Sysmon" in (system["Channel"] or "")
                if (sysmon and code == 1) or (system["Channel"] == "Security" and code in (4688, 4624, 4625)):
                    row = {k: v for k, v in (event.get("EventData") or {}).items() if k != "#attributes"}
                    row.update(EventID=code, Channel=system["Channel"], Hostname=system["Computer"])
                    row["@timestamp"] = record["timestamp"].replace(" ", "T")[:23] + "Z"
                    rows.append(row)
        except RuntimeError as error:
            print("stopped early:", member.name, str(error)[:90], file=sys.stderr)
        w.write(json.dumps({"name": member.name.split("/", 1)[1].removesuffix(".evtx"), "rows": rows}) + "\n")
