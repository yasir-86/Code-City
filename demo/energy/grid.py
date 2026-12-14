"""Night network · energy / grid."""

class Grid:
    layer = "energy"

    def __init__(self, name, x=0, y=0):
        self.name = name
        self.x = x
        self.y = y
        self.nodes = []
