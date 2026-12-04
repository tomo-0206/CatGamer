"""Extract the Google SDK archives only after matching the official index checksum."""
from pathlib import Path
import hashlib
import shutil
import zipfile

ROOT = Path(__file__).resolve().parent
TOOLS = ROOT / 'tools'
for name, digest, dest in [
    ('build-tools.zip', '93ab8ce91230e067b5add4bfa79919c52b27f072', 'build-tools'),
    ('platform.zip', '0bb560a90a7a2cbd0dd8348224d518b638fe7949', 'platform'),
]:
    archive = TOOLS / name
    assert hashlib.sha1(archive.read_bytes()).hexdigest() == digest, 'SDK checksum mismatch: ' + name
    folder = TOOLS / dest
    folder.mkdir(exist_ok=True)
    with zipfile.ZipFile(archive) as bundle:
        for info in bundle.infolist():
            assert not info.filename.startswith('/') and '..' not in Path(info.filename).parts
            target = folder / info.filename
            bundle.extract(info, folder)
            mode = info.external_attr >> 16
            if mode and target.is_file(): target.chmod(mode & 0o777)
    print('Verified and extracted', name)
