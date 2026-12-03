"""Extract only pinned pure layout functions, never run the production HTML."""
from hashlib import sha256
from pathlib import Path
import re,sys,json
source=Path(sys.argv[1]).read_bytes()
LEGACY="7e6e2b8de44e1eb4888b34f012288c32e24643eafe9c350fe79e9881935cb318"
CURRENT="20dee547e85788b809b0cb377ded1e189ca09d60e1a5e989116c75b48975f9bd"
digest=sha256(source).hexdigest()
if digest not in (LEGACY,CURRENT):
    raise SystemExit("Unexpected v306 runtime")
text=source.decode("utf-8")
if digest==CURRENT:
    # v30605 stores the application as a JSON string behind an IndexedDB
    # startup gate. Decode only that exact pinned string; never run JS.
    marker="\n const html="
    if text.count(marker)!=1 or "await mk306Runtime.boot(drain)" not in text:
        raise SystemExit("Unexpected IndexedDB bootstrap")
    suffix=text.split(marker,1)[1]
    text,end=json.JSONDecoder().raw_decode(suffix)
    if not isinstance(text,str) or not text.lower().startswith("<!doctype html") or not suffix[end:].startswith(";\n const drain="):
        raise SystemExit("Invalid embedded application document")
def section(first,last):
    a=list(re.finditer(r"(?m)^function "+re.escape(first)+r"\(",text))
    b=list(re.finditer(r"(?m)^function "+re.escape(last)+r"\(",text))
    assert len(a)==len(b)==1 and a[0].start()<b[0].start(),(first,last)
    return text[a[0].start():b[0].start()]
pieces=[section("divisionSteps","countMarks"),section("digits","toggleDot"),section("columnMultiplyCarryRow","columnCellsHtml")]
out="/* Generated from accepted v306 HTML; only pure layout functions. */\nconst blockSession=true;\n"+"\n".join(pieces)+"\nexport {divisionSteps,calcCarries,calcBorrows,calcMulCarries,columnExerciseModel};\n"
Path(sys.argv[2]).write_text(out,encoding="utf-8")
print("PASS_V307_EXACT_COLUMN_LAYOUT",sha256(out.encode()).hexdigest())
