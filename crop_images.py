from PIL import Image
from pathlib import Path

source_folder = Path("images/Sonstiges")
destination_folder = Path("images/Sonstiges_cropped")

for source in source_folder.glob("*.png"):
    destination = destination_folder / source.name

    image = Image.open(source).convert("RGBA")
    bbox = image.getchannel("A").getbbox()

    if bbox:
        cropped = image.crop(bbox)

        destination.parent.mkdir(parents=True, exist_ok=True)
        cropped.save(destination)

        print("Zugeschnitten:", source.name)
    else:
        print(source.name, "ist vollständig transparent!")

print("Fertig!")