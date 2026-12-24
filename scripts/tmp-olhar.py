import base64, glob, io, os, sys
from PIL import Image
for d in sorted(glob.glob(sys.argv[1] + "/*")):
    n = os.path.basename(d)
    if not (n[0].isdigit() or n.startswith("arrastar-alto-esquerda-aberto")): continue
    fs = sorted(glob.glob(d + "/*.png"))[:12]
    if not fs: continue
    im = [Image.open(f).convert("RGB") for f in fs]
    w, h = im[0].size
    o = Image.new("RGB", (w * 6, h * ((len(im) + 5) // 6)))
    for i, x in enumerate(im): o.paste(x, (w * (i % 6), h * (i // 6)))
    o = o.resize((o.width * 7 // 10, o.height * 7 // 10))
    b = io.BytesIO(); o.save(b, "JPEG", quality=72)
    t = base64.b64encode(b.getvalue()).decode()
    print("FOTO", n, [os.path.basename(f) for f in fs])
    for i in range(0, len(t), 3000): print("B64", t[i:i + 3000])
