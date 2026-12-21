"""Physical finishes and light guides for the P-02 airframe."""
from finishes import grain, material


class Alloys:
    def __init__(self):
        self.ti = material('Ti-6 • satin ice', (.55, .61, .675), .68, .272, .31)
        self.white = material('Pearl ceramic • upper', (.78, .81, .84), .49, .236, .47)
        self.dark = material('Niobium • armour', (.075, .105, .145), .78, .29, .16)
        self.edge = material('Polished Inconel', (.63, .69, .77), .92, .205, .14)
        self.paint = material('VELA • burnt orange', (.94, .124, .009), .48, .228, .47)
        self.cu = material('Anodized copper', (.68, .236, .063), .82, .235, .35)
        self.rubber = material('Nitrile • tyre', (.012, .014, .018), .02, .58)
        self.seal = material('Black • access seam', (.009, .014, .021), .39, .39)
        self.carbon = grain(material('Carbon • composite', (.027, .037, .052), .61, .32), 380, .00026, True)
        self.fan = material('Blue steel • impeller', (.12, .165, .22), .76, .26, .22)
        self.glass = material('Indigo • solar canopy', (.008, .028, .055), .50, .107, .6)
        self.warm = material('Plasma • amber', (1, .15, .009), .18, .21, glow=4.2)
        self.cool = material('Ice • landing beams', (.44, .85, 1), .13, .15, glow=5)
        self.red = material('Port • ruby', (1, .012, .004), .25, .21, glow=4.3)
        self.green = material('Starboard • jade', (.008, 1, .65), .25, .2, glow=3.2)
