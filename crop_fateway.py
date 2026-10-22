
from PIL import Image
from pathlib import Path

source = Path("images/Fateway")
destination = Path("images/Fateway_cropped")

# Nur Logo und einzelne Spielfelder zuschneiden
files_to_crop = [
    "Portal neuLogo@3x.png",
    "Portal neuField_All@3x.png",
    "Portal neuField_Ereignis@3x.png",
    "Portal neuField_Minigame@3x.png",
    "Portal neuField_Ruhefeld@3x.png",
    "Portal neuField_Shop@3x.png",
    "Portal neuField_Stop@3x.png",
]

destination.mkdir(parents=True, exist_ok=True)

for filename in files_to_crop:
    file = source / filename

    if not file.exists():
        print("Nicht gefunden:", filename)
        continue

    with Image.open(file) as img:
        image = img.convert("RGBA")
        bbox = image.getchannel("A").getbbox()

        if bbox:
            cropped = image.crop(bbox)
            cropped.save(destination / filename)
            print("Zugeschnitten:", filename)

print("Fateway fertig!")
