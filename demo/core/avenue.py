"""Night network · core / avenue."""

class Avenue:
    layer = "core"

    def __init__(self, name, x=0, y=0):
        self.name = name
        self.x = x
        self.y = y
        self.nodes = []
