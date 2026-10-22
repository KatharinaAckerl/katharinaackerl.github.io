from PIL import Image
files = [
 "images/Cosmo_cropped/Cosmo_walk/Astronaut_front/boy/boy_walk_front0001.png",
 "images/Cosmo_cropped/Cosmo_walk/Astronaut_front/girl/girl_walk_front0001.png",
 "images/Cosmo_cropped/Roboter/Roboter.png",
 "images/Cosmo_cropped/Fisher/AlienFisher_BodyFull@3x.png",
 "images/Cosmo_cropped/Kristall/AlienEnergy_BodyFull@3x.png",
 "images/Cosmo_cropped/Science/AlienScience_BodyFull@3x.png",
]
for f in files:
    im = Image.open(f).convert("RGBA")
    w, h = im.size
    bbox = im.getchannel("A").getbbox()   # (links, oben, rechts, unten) des sichtbaren Teils
    print(f.split("/")[-1], f"{w}x{h}", "Rand unten:", h - bbox[3], "Rand oben:", bbox[1])