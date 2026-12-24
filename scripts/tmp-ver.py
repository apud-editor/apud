import base64, glob, io, os, sys
from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + "/*.png")):
    o = Image.open(f).convert("RGB").resize((1280, 720))
    b = io.BytesIO(); o.save(b, "JPEG", quality=70)
    t = base64.b64encode(b.getvalue()).decode()
    print("FOTO", os.path.basename(f))
    for i in range(0, len(t), 3000): print("B64", t[i:i + 3000])
