import io, hashlib, csv, zipfile, base64, re, json
from pathlib import PurePosixPath
from PIL import Image
from core import X, D, U, np

deny = set(json.loads((D / "deny.json").read_text()))


def sha(x):
    return hashlib.sha256(x.tobytes()).hexdigest()


known = {sha(X[i]): int(i) for i in U}
header = ["image_id"] + ["pixel_" + str(i) for i in range(3072)]


def example(n):
    f = io.StringIO()
    w = csv.writer(f)
    w.writerow(header)
    for i in U[:n]:
        w.writerow([str(i), *X[i].flatten().tolist()])
    return f.getvalue()


def image(data):
    with Image.open(io.BytesIO(data)) as im:
        if (
            im.format not in ("JPEG", "PNG")
            or im.size != (32, 32)
            or im.mode != "RGB"
            or getattr(im, "n_frames", 1) != 1
        ):
            raise ValueError("Use a 32 × 32 RGB PNG or JPEG.")
        return np.asarray(im).transpose(2, 0, 1).copy()


def thumb(x):
    f = io.BytesIO()
    Image.fromarray(x.transpose(1, 2, 0)).save(f, "PNG")
    return "data:image/png;base64," + base64.b64encode(f.getvalue()).decode()


def rows(data):
    if data.startswith(b"PK"):
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            files = z.infolist()
            if len(files) > 1050 or sum(f.file_size for f in files) > 16_000_000:
                raise ValueError("ZIP too large")
            for f in files:
                path = PurePosixPath(f.filename)
                if (
                    path.is_absolute()
                    or ".." in path.parts
                    or chr(92) in f.filename
                    or ":" in f.filename
                    or f.file_size > 65536
                    or f.flag_bits & 1
                ):
                    raise ValueError("Unsafe archive")
                if not f.is_dir():
                    yield path.stem, image(z.read(f))
    else:
        reader = csv.reader(io.StringIO(data.decode("utf-8-sig")))
        if next(reader, None) != header:
            raise ValueError(
                "Use the template header with 3072 channel-first pixels and no labels."
            )
        for row in reader:
            if len(row) != 3073 or any(
                not x.isascii() or not x.isdigit() or len(x) > 3 or int(x) > 255
                for x in row[1:]
            ):
                raise ValueError("Expected 3072 integers from 0 to 255 per row.")
            yield row[0], np.array(row[1:], dtype=np.uint8).reshape(3, 32, 32)


def validate(data):
    ids = set()
    seen = set()
    valid = []
    labels = []
    dup = over = total = 0
    for name, x in rows(data):
        total += 1
        if total > 1000:
            raise ValueError("Maximum 1,000 images")
        if not re.fullmatch("[A-Za-z0-9_][A-Za-z0-9_.-]{0,62}", name):
            raise ValueError(
                "Use letters, digits, underscores, dots and hyphens in image IDs."
            )
        h = sha(x)
        if name in ids or h in seen:
            dup += 1
            continue
        ids.add(name)
        seen.add(h)
        if h in deny or (
            name.isdigit() and int(name) < 50000 and known.get(h) != int(name)
        ):
            over += 1
            continue
        valid.append(x)
        labels.append(name)
    return (
        np.asarray(valid),
        labels,
        dict(total=total, eligible=len(valid), duplicates=dup, conflicts=over),
    )
