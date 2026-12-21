from pathlib import Path
s=Path('tools/captain_probe.cjs').read_text().replace('../p6c5-delivery/Veilwards_P-VIS-02-P06-C05_Solo.html','../p7-delivery/Veilwards_P-VIS-02-P07-P01_Solo.html').replace('42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f','918af10dc24a2426c61e72155ad79a185602744518193d7cc3c5e73f3df51f89')
Path('../compat/pair.cjs').write_text(s)
